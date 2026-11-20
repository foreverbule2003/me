const admin = require("firebase-admin");

// 初始化 Admin SDK;失敗回傳 false
function initAdmin() {
  if (admin.apps.length > 0) return true;
  const { getFirebaseAdmin } = require("../../tools/firebase-utils");
  try {
    getFirebaseAdmin();
    return true;
  } catch (e) {
    console.warn("[Cloud] Firebase init failed in hot-cb-cloud:", e.message);
    return false;
  }
}

// 該交易日的快照是否已在雲端;初始化失敗回傳 false(照常去抓)
async function snapshotExists(dateId) {
  if (!initAdmin()) return false;
  const doc = await admin
    .firestore()
    .collection("hot_cb_snapshots")
    .doc(dateId)
    .get();
  return doc.exists;
}

/**
 * Hot CB Cloud Service (Backend/Admin version)
 * 負責將爬取到的數據推送到 Firestore
 */
async function saveSnapshotToCloud(data) {
  // Firebase 初始化失敗(例如沒有憑證)就回傳 null,跳過雲端寫入
  if (!initAdmin()) return null;

  try {
    const db = admin.firestore();

    // 1. Save to daily collection (for history archive)
    // Document ID format: YYYY-MM-DD,用資料本身的交易日(dataDate)。
    // 沒有 dataDate 就不寫:用今天當 ID 會把前一天的資料存成今天。
    if (!data.dataDate) {
      throw new Error("資料沒有交易日 (dataDate)，不寫入快照。");
    }
    const today = new Date();
    const dateId = data.dataDate;

    const docRef = db.collection("hot_cb_snapshots").doc(dateId);

    // --- 防重複寫入：該交易日已有快照則跳過，避免重複扣費 ---
    const existing = await docRef.get();
    if (existing.exists) {
      console.log(`[Cloud] ⏭️  快照已存在 (${dateId})，跳過寫入。`);
      return { dateId, written: false };
    }

    const payload = {
      ...data,
      timestamp: admin.firestore.FieldValue.serverTimestamp(),
      lastUpdated: today.toISOString(),
    };

    await docRef.set(payload);
    console.log(
      `[Cloud] Snapshot saved to Firestore: hot_cb_snapshots/${dateId}`,
    );

    // 2. Also update "latest" pointer for quick frontend access
    await db.collection("hot_cb_meta").doc("latest").set({
      lastDateId: dateId,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    });

    return { dateId, written: true };
  } catch (error) {
    console.error("[Cloud] Error saving to Firestore:", error.message);
    throw error;
  }
}

async function updateMasterMetadata(items) {
  if (!admin.apps.length) return; // Wait for init
  const db = admin.firestore();
  const batch = db.batch();
  let count = 0;

  items.forEach((item) => {
    if (!item.code) return;
    const ref = db.collection("cb_history").doc(item.code);
    // Only update static fields to avoid overwriting user stockPrice if stale
    batch.set(
      ref,
      {
        name: item.name,
        underlyingCode: item.underlyingCode || "",
        lastUpdated: new Date().toISOString(),
      },
      { merge: true },
    );
    count++;
  });

  if (count > 0) {
    await batch.commit();
    console.log(
      `[Cloud] Updated ${count} items in Master Metadata (cb_history)`,
    );
  }
}

module.exports = {
  snapshotExists,
  saveSnapshotToCloud,
  updateMasterMetadata,
};
