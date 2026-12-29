export function mapDropdown(data, name) {
  const records = data?.Data?.[name];
  if (data?.Success !== true || !Array.isArray(records)) {
    throw new Error(
      typeof data?.Message === 'string' && data.Message.trim()
        ? data.Message
        : `Unable to load ${name.toLowerCase()} options.`,
    );
  }
  const ids = new Set();
  return records.map((record) => {
    if (
      !Number.isSafeInteger(record?.Id) ||
      record.Id <= 0 ||
      ids.has(record.Id) ||
      typeof record.Name !== 'string' ||
      !record.Name.trim()
    ) {
      throw new Error(`Invalid ${name.toLowerCase()} options response.`);
    }
    ids.add(record.Id);
    return { value: String(record.Id), label: record.Name };
  });
}
