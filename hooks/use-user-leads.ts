import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';

import { db } from '@/firebase/config';
import { sortLeadsNewestFirst } from '@/lib/lead-utils';
import { LeadRecord } from '@/types/lead';

export function useUserLeads(userId?: string) {
  const [leads, setLeads] = useState<LeadRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!userId) {
      setLeads([]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    const leadsQuery = query(collection(db, 'leads'), where('userId', '==', userId));

    return onSnapshot(
      leadsQuery,
      (snapshot) => {
        const nextLeads = snapshot.docs.map((doc) => ({
          id: doc.id,
          ...(doc.data() as Omit<LeadRecord, 'id'>),
        }));

        setLeads(sortLeadsNewestFirst(nextLeads));
        setLoading(false);
      },
      (nextError) => {
        setError(nextError.message);
        setLoading(false);
      }
    );
  }, [userId]);

  return { leads, loading, error };
}
