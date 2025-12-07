import { supabase } from '@/lib/supabase';
import {
  getUnsyncedJournalEntries,
  markJournalEntrySynced,
  getUnsyncedCheckIns,
  markCheckInSynced,
  OfflineJournalEntry,
  OfflineCheckIn,
} from './offlineStorage';

interface SyncResult {
  journalSynced: number;
  checkInsSynced: number;
  errors: string[];
}

export const syncOfflineData = async (userId: string): Promise<SyncResult> => {
  const result: SyncResult = {
    journalSynced: 0,
    checkInsSynced: 0,
    errors: [],
  };

  // Sync journal entries
  try {
    const unsyncedJournals = await getUnsyncedJournalEntries();
    for (const entry of unsyncedJournals) {
      if (entry.user_id === userId || !entry.user_id) {
        const { error } = await supabase.from('journal_entries').insert({
          user_id: userId,
          content: entry.content,
          prompt: entry.prompt,
          created_at: entry.created_at,
        });
        if (!error) {
          await markJournalEntrySynced(entry.id);
          result.journalSynced++;
        } else {
          result.errors.push(`Journal sync error: ${error.message}`);
        }
      }
    }
  } catch (err) {
    result.errors.push(`Journal sync failed: ${err}`);
  }

  // Sync check-ins
  try {
    const unsyncedCheckIns = await getUnsyncedCheckIns();
    for (const checkIn of unsyncedCheckIns) {
      if (checkIn.user_id === userId || !checkIn.user_id) {
        const { error } = await supabase.from('check_ins').insert({
          user_id: userId,
          energy_level: checkIn.energy_level,
          body_sensations: checkIn.body_sensations,
          emotion: checkIn.emotion,
          iam_statement: checkIn.iam_statement,
          created_at: checkIn.created_at,
        });
        if (!error) {
          await markCheckInSynced(checkIn.id);
          result.checkInsSynced++;
        } else {
          result.errors.push(`Check-in sync error: ${error.message}`);
        }
      }
    }
  } catch (err) {
    result.errors.push(`Check-in sync failed: ${err}`);
  }

  return result;
};

export const getUnsyncedCount = async (): Promise<number> => {
  try {
    const journals = await getUnsyncedJournalEntries();
    const checkIns = await getUnsyncedCheckIns();
    return journals.length + checkIns.length;
  } catch {
    return 0;
  }
};

export const hasPendingSync = async (): Promise<boolean> => {
  const count = await getUnsyncedCount();
  return count > 0;
};
