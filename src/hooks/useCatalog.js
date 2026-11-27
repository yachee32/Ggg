import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { FALLBACK_MASTERS, FALLBACK_SERVICES } from "../lib/content";

function useList(loader, fallback) {
  const [items, setItems] = useState(fallback);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    loader()
      .then((data) => {
        if (active && Array.isArray(data) && data.length) setItems(data);
      })
      .catch(() => {
        /* остаёмся на локальных данных */
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [loader]);

  return { items, loading };
}

export function useServices() {
  const { items, loading } = useList(api.services, FALLBACK_SERVICES);
  return { services: items, loading };
}

export function useMasters() {
  const { items, loading } = useList(api.masters, FALLBACK_MASTERS);
  return { masters: items, loading };
}

function useSingle(loader, fallbackList, slug) {
  const [item, setItem] = useState(null);
  const [state, setState] = useState("loading");

  useEffect(() => {
    if (!slug) {
      setItem(null);
      setState("notfound");
      return undefined;
    }
    let active = true;
    setState("loading");
    setItem(null);
    loader(slug)
      .then((data) => {
        if (!active) return;
        setItem(data);
        setState("ok");
      })
      .catch((error) => {
        if (!active) return;
        if (error.status === 404) {
          setState("notfound");
          return;
        }
        const fallback = fallbackList.find((entry) => entry.slug === slug);
        if (fallback) {
          setItem(fallback);
          setState("ok");
        } else {
          setState("error");
        }
      });
    return () => {
      active = false;
    };
  }, [loader, fallbackList, slug]);

  return {
    item,
    loading: state === "loading",
    notFound: state === "notfound",
    failed: state === "error",
  };
}

export function useService(slug) {
  const { item, ...rest } = useSingle(api.service, FALLBACK_SERVICES, slug);
  return { service: item, ...rest };
}

export function useMaster(slug) {
  const { item, ...rest } = useSingle(api.master, FALLBACK_MASTERS, slug);
  return { master: item, ...rest };
}
