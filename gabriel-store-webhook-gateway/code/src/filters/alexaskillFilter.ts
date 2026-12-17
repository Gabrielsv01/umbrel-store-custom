export function alexaskillFilter(payload: any, config: any): boolean {
  const applicationId = payload?.session?.application?.applicationId;
  if (config?.applicationId) {
    if (!applicationId) return false;
    if (config.applicationId !== applicationId.toString()) {
      return false;
    }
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
