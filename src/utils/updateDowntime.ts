// In-memory leases belong to mounted update controllers, never to stored IDs.
const owners = new Set<symbol>();

export function beginUpdateDowntime(): () => void {
  const owner = Symbol('system-update');
  owners.add(owner);
  return () => {
    owners.delete(owner);
  };
}

export function isUpdateDowntime(): boolean {
  return owners.size > 0;
}
