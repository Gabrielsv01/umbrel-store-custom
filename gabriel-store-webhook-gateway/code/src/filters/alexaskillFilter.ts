export function alexaskillFilter(payload: any, config: any): boolean {
  const rawAppId = payload?.session?.application?.applicationId;
  const applicationId =
    typeof rawAppId === "string" || typeof rawAppId === "number"
      ? String(rawAppId)
      : null;

  if (
    config.applicationId &&
    (!applicationId || config.applicationId !== applicationId)
  ) {
    return false;
  }

  if (config?.userIds) {
    const requestUserId = payload?.session?.user?.userId ?? payload?.userId;
    if (!requestUserId) return false;

    const allowedUserIds = Array.isArray(config.userIds)
      ? config.userIds
      : config.userIds
          .toString()
          .split(",")
          .map((id: string) => id.trim());

    if (!allowedUserIds.includes(requestUserId)) {
      return false;
    }
  }

  if (!config?.applicationId && !config?.userIds) {
    return false;
  }

  return true;
}
