"use client";

import { useCallback, useRef, useState } from "react";

export function useUndoRedo<T>(initialValue: T) {
  const [present, setPresent] = useState(initialValue);
  const presentRef = useRef(initialValue);
  const pastRef = useRef<T[]>([]);
  const futureRef = useRef<T[]>([]);
  const transactionRef = useRef<T | null>(null);
  const [canUndo, setCanUndo] = useState(false);
  const [canRedo, setCanRedo] = useState(false);

  const updatePresent = useCallback((value: T) => {
    presentRef.current = value;
    setPresent(value);
  }, []);

  const commit = useCallback(
    (value: T) => {
      pastRef.current.push(presentRef.current);
      futureRef.current = [];
      updatePresent(value);
      setCanUndo(true);
      setCanRedo(false);
    },
    [updatePresent],
  );

  const preview = useCallback(
    (value: T) => {
      updatePresent(value);
    },
    [updatePresent],
  );

  const beginTransaction = useCallback(() => {
    transactionRef.current = presentRef.current;
  }, []);

  const endTransaction = useCallback(() => {
    const transactionStart = transactionRef.current;
    transactionRef.current = null;
    if (
      transactionStart &&
      transactionStart !== presentRef.current
    ) {
      pastRef.current.push(transactionStart);
      futureRef.current = [];
      setCanUndo(true);
      setCanRedo(false);
    }
  }, []);

  const undo = useCallback(() => {
    const previous = pastRef.current.pop();
    if (!previous) return;
    futureRef.current.push(presentRef.current);
    updatePresent(previous);
    setCanUndo(pastRef.current.length > 0);
    setCanRedo(true);
  }, [updatePresent]);

  const redo = useCallback(() => {
    const next = futureRef.current.pop();
    if (!next) return;
    pastRef.current.push(presentRef.current);
    updatePresent(next);
    setCanUndo(true);
    setCanRedo(futureRef.current.length > 0);
  }, [updatePresent]);

  return {
    present,
    commit,
    preview,
    beginTransaction,
    endTransaction,
    undo,
    redo,
    canUndo,
    canRedo,
  };
}
