"use client";

import { useCallback, useEffect, useState } from "react";
import { apiFetch, readJsonSafe } from "@/lib/api";

export function useFetch(url, options = {}) {
  const { immediate = true } = options;
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(immediate);
  const [error, setError] = useState(null);

  const execute = useCallback(
    async (overrideUrl = url) => {
      if (!overrideUrl) return null;
      setLoading(true);
      setError(null);
      try {
        const res = await apiFetch(overrideUrl);
        const json = await readJsonSafe(res, "Request failed");
        if (!res.ok) {
          throw new Error(json.message || json.error || "Request failed");
        }
        setData(json);
        return json;
      } catch (err) {
        setError(err.message || "Unexpected error");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [url]
  );

  useEffect(() => {
    if (!immediate || !url) return;
    let active = true;
    apiFetch(url)
      .then(async (res) => {
        const json = await readJsonSafe(res, "Request failed");
        if (!res.ok) throw new Error(json.message || json.error || "Request failed");
        return json;
      })
      .then((json) => {
        if (active) {
          setData(json);
          setError(null);
        }
      })
      .catch((err) => {
        if (active) setError(err.message || "Unexpected error");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [immediate, url]);

  return { data, loading, error, refetch: execute, setData };
}
