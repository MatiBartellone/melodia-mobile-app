export const REGIONS = [
  { code: "AR", name: "Argentina" },
  { code: "BR", name: "Brazil" },
  { code: "CL", name: "Chile" },
  { code: "UY", name: "Uruguay" },
  { code: "US", name: "United States" },
  { code: "GB", name: "United Kingdom" },
  { code: "ES", name: "España" },
  { code: "MX", name: "México" },
  { code: "CO", name: "Colombia" },
  { code: "PE", name: "Perú" },
];

export function getRegionName(code: string): string {
  const region = REGIONS.find(r => r.code === code);
  return region ? region.name : code;
}