import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export function useLiveUser() {
  const [userId, setUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let mounted = true;
    void supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      setUserId(data.user?.id ?? null);
      setLoading(false);
    });
    return () => {
      mounted = false;
    };
  }, []);

  return { userId, loading, signedIn: Boolean(userId) };
}
