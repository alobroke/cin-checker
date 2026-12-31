
export interface CompanyRecord {
  cin: string;
  verified: boolean;
  company_name?: string;
  registration_date?: string;
  company_category?: string;
  company_class?: string;
  listing_status?: string;
  authorized_capital?: number;
  paidup_capital?: number;
  roc?: string;
  address?: string;
  pin_code?: string;
  state?: string;
  company_status?: string;
  sub_category?: string;
  industrial_classification?: string;
  message?: string;
}

const API_URL = (
  import.meta.env.VITE_API_URL ||
  "https://cin-checker-le1q.onrender.com"
).replace(/\/+$/, "");

export async function verifyCompany(
  cin: string
): Promise<CompanyRecord> {
  const response = await fetch(
    `${API_URL}/company/${encodeURIComponent(cin)}`
  );

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  return response.json();
}

export async function verifyCompanies(
  cins: string[]
): Promise<CompanyRecord[]> {
  const response = await fetch(`${API_URL}/companies/bulk`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ cins }),
  });

  if (!response.ok) {
    throw new Error(`API request failed: ${response.status}`);
  }

  const data = await response.json();
  return data.results;
}
