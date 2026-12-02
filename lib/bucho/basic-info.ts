export const BUCHO_BASIC_INFO_KEY = "bucho-basic-info-v1";

export const managementSizeOptions = ["0名", "1〜5名", "6〜10名", "11〜20名", "21〜50名", "51名以上"] as const;

export type BuchoBasicInfo = {
  companyName: string;
  name: string;
  email: string;
  department: string;
  position: string;
  managementSize: string;
};

export const emptyBuchoBasicInfo: BuchoBasicInfo = {
  companyName: "", name: "", email: "", department: "", position: "", managementSize: ""
};

export function parseBuchoBasicInfo(value: unknown): BuchoBasicInfo | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const input = value as Record<string, unknown>;
  const result = { ...emptyBuchoBasicInfo };
  for (const key of Object.keys(result) as (keyof BuchoBasicInfo)[]) {
    if (typeof input[key] !== "string") return null;
    result[key] = input[key].trim();
    if (result[key].length > (key === "email" ? 254 : 100) || /[\u0000-\u001f\u007f]/.test(result[key])) return null;
  }
  if (!result.companyName || !result.name || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(result.email)) return null;
  if (result.managementSize && !managementSizeOptions.some((size) => size === result.managementSize)) return null;
  result.email = result.email.toLowerCase();
  return result;
}
