import deviceStorage from '@react-native-async-storage/async-storage';
import { Crop, WorkLog, PesticideLog, LaborPayment } from './types';
import { auth, db, ensureAuthenticated } from './firebase';

let webWorkspace: { uid: string; code: string } | undefined;

export function configureWebWorkspace(uid: string, code: string) {
  if (webWorkspace?.uid !== uid || webWorkspace.code !== code) webWorkspace = { uid, code };
}

function scopedKey(key: string) {
  if (!webWorkspace) return key;
  if (auth.currentUser?.uid !== webWorkspace.uid) throw new Error('Farm session ended');
  return `farm:${webWorkspace.uid}:${webWorkspace.code}:${key}`;
}

const AsyncStorage = {
  getItem: (key: string) => deviceStorage.getItem(scopedKey(key)),
  setItem: (key: string, value: string) => deviceStorage.setItem(scopedKey(key), value),
  removeItem: (key: string) => deviceStorage.removeItem(scopedKey(key)),
};
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  getDocsFromServer,
  query, 
  where 
} from 'firebase/firestore';

const STORAGE_KEYS = {
  CROPS: 'crop_monitor_crops_v3',
  WORK_LOGS: 'crop_monitor_work_logs_v3',
  PESTICIDE_LOGS: 'crop_monitor_pesticide_logs_v3',
  LABOR_PAYMENTS: 'crop_monitor_labor_payments_v3',
  SYNC_CODE: 'crop_monitor_sync_code_v1',
  SYNC_QUEUE: 'crop_monitor_sync_queue_v1',
};

interface SyncOperation {
  id: string;
  action: 'add' | 'update' | 'delete';
  type: 'crop' | 'workLog' | 'pesticideLog' | 'laborPayment';
  payload: any;
}

// Default perennial crop mock data
const MOCK_CROPS = (syncCode: string): Crop[] => [
  {
    id: 'crop-1',
    name: 'Hillside Pepper Plot',
    type: 'Pepper',
    variety: 'Panniyur-1',
    field: 'North-East Slope',
    plantingDate: '2021-05-15',
    expectedHarvestDate: '2026-12-10',
    stage: 'Fruiting',
    notes: 'Black pepper vines are in their 5th year. Growing on Glyricidia standards. Canopy density is good.',
    syncCode,
  },
  {
    id: 'crop-2',
    name: 'Valley View Cardamom',
    type: 'Cardamom',
    variety: 'NJallani',
    field: 'Shade Valley Plot A',
    plantingDate: '2023-09-20',
    expectedHarvestDate: '2026-11-30',
    stage: 'Flowering',
    notes: 'High-yield NJallani cardamom clones. Needs active shade regulation and weed trashing. Basin mulching completed.',
    syncCode,
  },
];

const MOCK_WORK_LOGS = (syncCode: string): WorkLog[] => [
  {
    id: 'work-101',
    cropId: 'crop-1',
    activityType: 'Planting',
    date: '2021-05-15',
    durationMinutes: 360,
    laborCost: 8000.0,
    materialCost: 5000.0,
    equipmentCost: 1500.0,
    totalCost: 14500.0,
    notes: 'Planted 150 Panniyur-1 pepper cuttings near support standard trees.',
    noOfWorkers: 16,
    laborCostPerWorker: 500.0,
    syncCode,
  },
  {
    id: 'work-102',
    cropId: 'crop-1',
    activityType: 'Vine Tying',
    date: '2025-06-10',
    durationMinutes: 180,
    laborCost: 3000.0,
    materialCost: 500.0,
    equipmentCost: 0.0,
    totalCost: 3500.0,
    notes: 'Tied growing pepper vines to support trees using eco-friendly jute twines.',
    noOfWorkers: 6,
    laborCostPerWorker: 500.0,
    syncCode,
  },
  {
    id: 'work-103',
    cropId: 'crop-1',
    activityType: 'Harvesting',
    date: '2026-02-10',
    durationMinutes: 480,
    laborCost: 4000.0,
    materialCost: 0.0,
    equipmentCost: 1000.0,
    totalCost: 5000.0,
    notes: 'Harvested black pepper berries. Dried under sun on mats.',
    yieldKg: 120,
    income: 72000.0,
    noOfWorkers: 8,
    laborCostPerWorker: 500.0,
    syncCode,
  },
  {
    id: 'work-104',
    cropId: 'crop-1',
    activityType: 'Spraying',
    date: '2026-07-02',
    durationMinutes: 120,
    laborCost: 1200.0,
    materialCost: 800.0,
    equipmentCost: 500.0,
    totalCost: 2500.0,
    notes: 'Applied copper oxychloride to prevent quick wilt (foot rot) after monsoon onset.',
    noOfWorkers: 2,
    laborCostPerWorker: 600.0,
    syncCode,
  },
  {
    id: 'work-105',
    cropId: 'crop-1',
    activityType: 'Revenue',
    date: '2026-02-15',
    durationMinutes: 0,
    laborCost: 0,
    materialCost: 0,
    equipmentCost: 0,
    totalCost: 0,
    notes: 'Sold premium dried black pepper spikes. Deducted processing/threshing charge.',
    manureName: 'Black Pepper',
    yieldKg: 100,
    income: 60000.0,
    pricePerKg: 600.0,
    processingCharge: 1500.0,
    syncCode,
  },
  {
    id: 'work-201',
    cropId: 'crop-2',
    activityType: 'Planting',
    date: '2023-09-20',
    durationMinutes: 400,
    laborCost: 10000.0,
    materialCost: 12000.0,
    equipmentCost: 2000.0,
    totalCost: 24000.0,
    notes: 'Completed cardomom sucker planting in rows across Shade Valley Plot A.',
    noOfWorkers: 20,
    laborCostPerWorker: 500.0,
    syncCode,
  },
  {
    id: 'work-202',
    cropId: 'crop-2',
    activityType: 'Shade Regulation',
    date: '2026-05-20',
    durationMinutes: 240,
    laborCost: 5000.0,
    materialCost: 0.0,
    equipmentCost: 2000.0,
    totalCost: 7000.0,
    notes: 'Pruned branches of shade trees to allow 40-50% light penetration during monsoon.',
    noOfWorkers: 5,
    laborCostPerWorker: 1000.0,
    syncCode,
  },
  {
    id: 'work-203',
    cropId: 'crop-2',
    activityType: 'Trashing',
    date: '2026-06-15',
    durationMinutes: 300,
    laborCost: 4000.0,
    materialCost: 0.0,
    equipmentCost: 0.0,
    totalCost: 4000.0,
    notes: 'Cleared dry leaves and old tillers around cardamom clumps. Cleared basins.',
    noOfWorkers: 8,
    laborCostPerWorker: 500.0,
    syncCode,
  },
  {
    id: 'work-204',
    cropId: 'crop-2',
    activityType: 'Harvesting',
    date: '2026-07-15',
    durationMinutes: 480,
    laborCost: 6000.0,
    materialCost: 0.0,
    equipmentCost: 1500.0,
    totalCost: 7500.0,
    notes: 'First picking round of cardamom capsules. Cured in local smoke house.',
    yieldKg: 35,
    rawYieldKg: 175,
    income: 52500.0,
    noOfWorkers: 10,
    laborCostPerWorker: 600.0,
    syncCode,
  },
];

const MOCK_PESTICIDE_LOGS = (syncCode: string): PesticideLog[] => [
  {
    id: 'pest-101',
    cropIds: ['crop-1'],
    pesticideName: 'Copper Oxychloride',
    dosage: '3g per Litre',
    appliedQuantity: '50 Litres',
    date: '2026-07-02',
    targetPest: 'Quick Wilt (Foot Rot)',
    activeIngredient: 'Copper',
    reentryHours: 24,
    withholdingDays: 14,
    cost: 800.0,
    noOfWorkers: 2,
    laborCostPerWorker: 600.0,
    syncCode,
  },
  {
    id: 'pest-201',
    cropIds: ['crop-2'],
    pesticideName: 'Thiodan',
    dosage: '2ml per Litre',
    appliedQuantity: '80 Litres',
    date: '2026-07-16',
    targetPest: 'Cardamom Thrips & Borers',
    activeIngredient: 'Endosulfan Alternative',
    reentryHours: 48,
    withholdingDays: 12,
    cost: 1500.0,
    noOfWorkers: 3,
    laborCostPerWorker: 600.0,
    syncCode,
  },
];

// --- Sync Code Configuration API ---
export const getSyncCode = async (): Promise<string> => {
  if (webWorkspace) return webWorkspace.code;
  try {
    const code = await AsyncStorage.getItem(STORAGE_KEYS.SYNC_CODE);
    return code || 'demofarm';
  } catch {
    return 'demofarm';
  }
};

export const saveSyncCode = async (code: string): Promise<void> => {
  if (webWorkspace) throw new Error('The farm is assigned to your account');
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.SYNC_CODE, code);

    // Clear local active cache when switching sync codes so we don't pollute the new space
    await AsyncStorage.removeItem(STORAGE_KEYS.CROPS);
    await AsyncStorage.removeItem(STORAGE_KEYS.WORK_LOGS);
    await AsyncStorage.removeItem(STORAGE_KEYS.PESTICIDE_LOGS);
    await AsyncStorage.removeItem(STORAGE_KEYS.LABOR_PAYMENTS);

    // Fetch cloud records for the new sync code or initialize database
    await fetchAndSyncAllData();
  } catch (e) {
    console.error('Failed to save sync code:', e);
  }
};

// --- Offline Queue Management ---
const getSyncQueue = async (): Promise<SyncOperation[]> => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.SYNC_QUEUE);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

const saveSyncQueue = async (queue: SyncOperation[]): Promise<void> => {
  await AsyncStorage.setItem(STORAGE_KEYS.SYNC_QUEUE, JSON.stringify(queue));
};

const queueOperation = (op: Omit<SyncOperation, 'id'>) => syncDocToCloud(op.action, op.type, op.payload);

// Helper to prevent Firestore operations from hanging indefinitely on poor network
const withTimeout = <T>(promise: Promise<T>, ms: number = 8000): Promise<T> => {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Operation timed out after ${ms}ms`));
    }, ms);

    promise
      .then((res) => {
        clearTimeout(timer);
        resolve(res);
      })
      .catch((err) => {
        clearTimeout(timer);
        reject(err);
      });
  });
};


const cloudCollections = {
  crop: ['crops', STORAGE_KEYS.CROPS],
  workLog: ['work_logs', STORAGE_KEYS.WORK_LOGS],
  pesticideLog: ['pesticide_logs', STORAGE_KEYS.PESTICIDE_LOGS],
  laborPayment: ['labor_payments', STORAGE_KEYS.LABOR_PAYMENTS],
} as const;

let activeSync: Promise<boolean> | undefined;
let queueWrites: Promise<void> = Promise.resolve();

function changeQueue(change: (queue: SyncOperation[]) => SyncOperation[]) {
  const write = queueWrites.then(async () => {
    await saveSyncQueue(change(await getSyncQueue()));
  });
  queueWrites = write.catch(() => {});
  return write;
}

const syncDocToCloud = async (
  action: SyncOperation['action'],
  type: SyncOperation['type'],
  payload: { id: string; syncCode?: string },
): Promise<void> => {
  const syncCode = payload.syncCode ?? await getSyncCode();
  await changeQueue(queue => [...queue, {
    id: `op-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    action, type, payload: { ...payload, syncCode },
  }]);
};

export const syncPendingQueue = async (): Promise<void> => {
  await fetchAndSyncAllData();
};

export function fetchAndSyncAllData(): Promise<boolean> {
  if (!activeSync) {
    activeSync = synchronizeFarm().finally(() => { activeSync = undefined; });
  }
  return activeSync;
}

async function synchronizeFarm(): Promise<boolean> {
  try {
    await ensureAuthenticated();
    const syncCode = await getSyncCode();
    const workspace = webWorkspace;
    const isCurrent = async () => webWorkspace === workspace &&
      (!workspace || auth.currentUser?.uid === workspace.uid) && await getSyncCode() === syncCode;
    await queueWrites;
    const operations = (await getSyncQueue()).filter(op =>
      op.payload.syncCode === syncCode || (!op.payload.syncCode && !workspace)
    );
    const completed = new Set<string>();
    for (const operation of operations) {
      if (!await isCurrent()) return false;
      try {
        const [collectionName] = cloudCollections[operation.type];
        const record = doc(db, collectionName, operation.payload.id);
        const request = operation.action === 'delete' ? deleteDoc(record) : setDoc(record, operation.payload);
        await withTimeout(request, 4000);
        completed.add(operation.id);
      } catch {
        break;
      }
    }

    const snapshots = await withTimeout(Promise.all(Object.entries(cloudCollections).map(async ([type, [name, key]]) => ({
      type, key, snapshot: await getDocsFromServer(query(collection(db, name), where('syncCode', '==', syncCode))),
    }))), 6000);
    if (!await isCurrent()) return false;

    await queueWrites;
    const remaining = (await getSyncQueue()).filter(op =>
      !completed.has(op.id) && (op.payload.syncCode === syncCode || (!op.payload.syncCode && !workspace))
    );
    for (const { type, key, snapshot } of snapshots) {
      if (!await isCurrent()) return false;
      const records = new Map(snapshot.docs.map(record => [record.id, { ...record.data(), id: record.id }]));
      for (const op of remaining) {
        if (op.type !== type) continue;
        if (op.action === 'delete') records.delete(op.payload.id);
        else records.set(op.payload.id, op.payload);
      }
      await AsyncStorage.setItem(key, JSON.stringify([...records.values()]));
    }
    await changeQueue(queue => queue.filter(op => !completed.has(op.id)));
    return remaining.length === 0;
  } catch (error) {
    console.warn('Farm sync unavailable:', error);
    return false;
  }
}

// Initialize DB: Ensure local cache is ready fast. Seed mock data if empty.
export const initializeDatabase = async (forceReset = false): Promise<void> => {
  if (webWorkspace) return;
  try {
    if (forceReset) {
      await deviceStorage.clear();
    }

    const syncCode = await getSyncCode();

    // Check if we have local crops (offline-first check)
    const localCropsData = await AsyncStorage.getItem(STORAGE_KEYS.CROPS);
    const localCrops: Crop[] = localCropsData ? JSON.parse(localCropsData) : [];

    // If completely empty, seed standard mock data locally immediately
    if (localCrops.length === 0) {
      console.log('Seeding mock data for sync code:', syncCode);
      const seedCrops = MOCK_CROPS(syncCode);
      const seedWorkLogs = MOCK_WORK_LOGS(syncCode);
      const seedPesticideLogs = MOCK_PESTICIDE_LOGS(syncCode);

      // Write mock data locally
      await AsyncStorage.setItem(STORAGE_KEYS.CROPS, JSON.stringify(seedCrops));
      await AsyncStorage.setItem(STORAGE_KEYS.WORK_LOGS, JSON.stringify(seedWorkLogs));
      await AsyncStorage.setItem(STORAGE_KEYS.PESTICIDE_LOGS, JSON.stringify(seedPesticideLogs));

      // Attempt to seed Firestore in the background without blocking local init
      (async () => {
        try {
          for (const crop of seedCrops) {
            await withTimeout(setDoc(doc(db, 'crops', crop.id), crop), 3000);
          }
          for (const log of seedWorkLogs) {
            await withTimeout(setDoc(doc(db, 'work_logs', log.id), log), 3000);
          }
          for (const pest of seedPesticideLogs) {
            await withTimeout(setDoc(doc(db, 'pesticide_logs', pest.id), pest), 3000);
          }
          console.log('Cloud seeding completed successfully.');
        } catch (e) {
          console.warn('Failed to upload seed data to cloud. Queued locally.', e);
          for (const crop of seedCrops) await queueOperation({ action: 'add', type: 'crop', payload: crop });
          for (const log of seedWorkLogs) await queueOperation({ action: 'add', type: 'workLog', payload: log });
          for (const pest of seedPesticideLogs) await queueOperation({ action: 'add', type: 'pesticideLog', payload: pest });
        }
      })();
    }
  } catch (error) {
    console.error('Failed to initialize database:', error);
  }
};

// --- Crop API ---
export const getCrops = async (): Promise<Crop[]> => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.CROPS);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveCrops = async (crops: Crop[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.CROPS, JSON.stringify(crops));
  } catch (e) {
    console.error('Error saving crops:', e);
  }
};



export const addCrop = async (crop: Omit<Crop, 'id'>): Promise<Crop> => {
  const syncCode = await getSyncCode();
  const newCrop: Crop = {
    ...crop,
    id: `crop-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    syncCode,
  };

  // 1. Update local cache immediately (< 5ms)
  const crops = await getCrops();
  crops.push(newCrop);
  await saveCrops(crops);

  // 2. Cloud sync
  await syncDocToCloud('add', 'crop', newCrop);

  return newCrop;
};

export const updateCrop = async (updatedCrop: Crop): Promise<void> => {
  const syncCode = await getSyncCode();
  const payload = { ...updatedCrop, syncCode };

  // 1. Update local cache immediately (< 5ms)
  const crops = await getCrops();
  const index = crops.findIndex((c) => c.id === payload.id);
  if (index !== -1) {
    crops[index] = payload;
    await saveCrops(crops);
  }

  // 2. Cloud sync
  await syncDocToCloud('update', 'crop', payload);
};

export const deleteCrop = async (cropId: string): Promise<void> => {
  // 1. Update local cache immediately
  const crops = await getCrops();
  await saveCrops(crops.filter((c) => c.id !== cropId));

  // 2. Background cloud delete
  await syncDocToCloud('delete', 'crop', { id: cropId });

  // Clean up related logs locally
  const logs = await getWorkLogs();
  const logsToDelete = logs.filter((l) => l.cropId === cropId);
  await saveWorkLogs(logs.filter((l) => l.cropId !== cropId));

  logsToDelete.forEach((log) => {
    syncDocToCloud('delete', 'workLog', { id: log.id });
  });

  const pestLogs = await getPesticideLogs();
  const updatedPestLogs = pestLogs
    .map((p) => ({ ...p, cropIds: (p.cropIds || []).filter((id) => id !== cropId) }))
    .filter((p) => p.cropIds.length > 0);
  await savePesticideLogs(updatedPestLogs);

  pestLogs.forEach((p) => {
    const updated = updatedPestLogs.find((up) => up.id === p.id);
    if (!updated) {
      syncDocToCloud('delete', 'pesticideLog', { id: p.id });
    } else {
      syncDocToCloud('update', 'pesticideLog', updated);
    }
  });
};

// --- Work Log API ---
export const getWorkLogs = async (): Promise<WorkLog[]> => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.WORK_LOGS);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveWorkLogs = async (logs: WorkLog[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.WORK_LOGS, JSON.stringify(logs));
  } catch (e) {
    console.error('Error saving work logs:', e);
  }
};

export const addWorkLog = async (log: Omit<WorkLog, 'id' | 'totalCost'>): Promise<WorkLog> => {
  const syncCode = await getSyncCode();
  const totalCost = Number(log.laborCost) + Number(log.materialCost) + Number(log.equipmentCost) + (log.processingCharge ?? 0);
  const newLog: WorkLog = {
    ...log,
    id: `work-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    totalCost,
    syncCode,
  };

  // 1. Update local cache immediately (< 5ms)
  const logs = await getWorkLogs();
  logs.push(newLog);
  await saveWorkLogs(logs);

  // 2. Fire-and-forget background cloud sync
  await syncDocToCloud('add', 'workLog', newLog);

  return newLog;
};

export const updateWorkLog = async (updatedLog: WorkLog): Promise<void> => {
  const syncCode = await getSyncCode();
  const totalCost = Number(updatedLog.laborCost) + Number(updatedLog.materialCost) + Number(updatedLog.equipmentCost) + (updatedLog.processingCharge ?? 0);
  const payload = { ...updatedLog, totalCost, syncCode };

  // 1. Update local cache immediately (< 5ms)
  const logs = await getWorkLogs();
  const index = logs.findIndex((l) => l.id === payload.id);
  if (index !== -1) {
    logs[index] = payload;
    await saveWorkLogs(logs);
  }

  // 2. Fire-and-forget background cloud sync
  await syncDocToCloud('update', 'workLog', payload);
};

export const deleteWorkLog = async (logId: string): Promise<void> => {
  // 1. Update local cache immediately
  const logs = await getWorkLogs();
  await saveWorkLogs(logs.filter((l) => l.id !== logId));

  // 2. Fire-and-forget background cloud delete
  await syncDocToCloud('delete', 'workLog', { id: logId });
};

// --- Pesticide Log API ---
export const getPesticideLogs = async (): Promise<PesticideLog[]> => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.PESTICIDE_LOGS);
    if (!data) return [];
    const parsed = JSON.parse(data);
    return parsed.map((item: any) => {
      // Data normalization for legacy schemas
      if (item.cropId && !item.cropIds) {
        return {
          id: item.id,
          pesticideName: item.pesticideName,
          dosage: item.dosage,
          appliedQuantity: item.appliedQuantity || '',
          date: item.date,
          cropIds: [item.cropId],
          syncCode: item.syncCode,
        };
      }
      return item;
    });
  } catch {
    return [];
  }
};

export const savePesticideLogs = async (logs: PesticideLog[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.PESTICIDE_LOGS, JSON.stringify(logs));
  } catch (e) {
    console.error('Error saving pesticide logs:', e);
  }
};


async function reconcileSprayExpenses(log: PesticideLog, remove = false) {
  const previous = await getWorkLogs();
  const linked = previous.filter(entry => entry.pesticideLogId === log.id);
  const labor = (log.noOfWorkers ?? 0) * (log.laborCostPerWorker ?? 0);
  const materials = log.cost ?? 0;
  const cropIds = [...new Set(log.cropIds)];
  const updated: WorkLog[] = remove || labor + materials <= 0 ? [] : cropIds.map((cropId, index) => {
    function allocated(amount: number) {
      const cents = Math.round(amount * 100);
      return (Math.round(cents * (index + 1) / cropIds.length) - Math.round(cents * index / cropIds.length)) / 100;
    }
    const laborCost = allocated(labor);
    const materialCost = allocated(materials);
    return {
      id: `${log.id}-expense-${cropId}`, cropId, pesticideLogId: log.id, activityType: 'Spraying',
      date: log.date, durationMinutes: 0, laborCost, materialCost, equipmentCost: 0,
      totalCost: laborCost + materialCost, notes: log.pesticideName, syncCode: log.syncCode,
    };
  });
  await saveWorkLogs([...previous.filter(entry => entry.pesticideLogId !== log.id), ...updated]);
  const updatedIds = new Set(updated.map(entry => entry.id));
  for (const entry of linked) {
    if (!updatedIds.has(entry.id)) await syncDocToCloud('delete', 'workLog', entry);
  }
  for (const entry of updated) await syncDocToCloud('update', 'workLog', entry);
}

export const addPesticideLog = async (log: Omit<PesticideLog, 'id'>): Promise<PesticideLog> => {
  const syncCode = await getSyncCode();
  const newLog: PesticideLog = {
    ...log,
    id: `pest-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    syncCode,
  };

  // 1. Update local cache immediately (< 5ms)
  const logs = await getPesticideLogs();
  logs.push(newLog);
  await savePesticideLogs(logs);

  // 2. Fire-and-forget background cloud sync
  await syncDocToCloud('add', 'pesticideLog', newLog);

  await reconcileSprayExpenses(newLog);

  return newLog;
};

export const updatePesticideLog = async (updatedLog: PesticideLog): Promise<void> => {
  const syncCode = await getSyncCode();
  const payload = { ...updatedLog, syncCode };

  // 1. Update local cache immediately
  const logs = await getPesticideLogs();
  const index = logs.findIndex((p) => p.id === payload.id);
  if (index !== -1) {
    logs[index] = payload;
    await savePesticideLogs(logs);
  }

  // 2. Fire-and-forget background cloud sync
  await syncDocToCloud('update', 'pesticideLog', payload);
  await reconcileSprayExpenses(payload);
};

export const deletePesticideLog = async (logId: string): Promise<void> => {
  // 1. Update local cache immediately
  const logs = await getPesticideLogs();
  await savePesticideLogs(logs.filter((l) => l.id !== logId));

  // 2. Fire-and-forget background cloud delete
  await syncDocToCloud('delete', 'pesticideLog', { id: logId });
  const deleted = logs.find(log => log.id === logId);
  if (deleted) await reconcileSprayExpenses(deleted, true);
};

// --- Labor Payment API ---
export const getLaborPayments = async (): Promise<LaborPayment[]> => {
  try {
    const data = await AsyncStorage.getItem(STORAGE_KEYS.LABOR_PAYMENTS);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
};

export const saveLaborPayments = async (payments: LaborPayment[]): Promise<void> => {
  try {
    await AsyncStorage.setItem(STORAGE_KEYS.LABOR_PAYMENTS, JSON.stringify(payments));
  } catch (e) {
    console.error('Error saving labor payments:', e);
  }
};

export const addLaborPayment = async (payment: Omit<LaborPayment, 'id'>): Promise<LaborPayment> => {
  const syncCode = await getSyncCode();
  const newPayment: LaborPayment = {
    ...payment,
    id: `labor-pay-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    syncCode,
  };

  // 1. Update local cache immediately
  const payments = await getLaborPayments();
  payments.push(newPayment);
  await saveLaborPayments(payments);

  // 2. Fire-and-forget background cloud sync
  await syncDocToCloud('add', 'laborPayment', newPayment);

  return newPayment;
};

export const deleteLaborPayment = async (paymentId: string): Promise<void> => {
  // 1. Update local cache immediately
  const payments = await getLaborPayments();
  await saveLaborPayments(payments.filter((p) => p.id !== paymentId));

  // 2. Background cloud delete
  await syncDocToCloud('delete', 'laborPayment', { id: paymentId });
};

