import { apiData } from '@/lib/api-client';

export interface EducationLoanFaqItem {
  question: string;
  answer: string;
}

export interface EducationLoanInfo {
  id: string;
  loanType: string;
  slug: string;
  subtitle?: string | null;
  overview?: string | null;
  typesInfo?: string | null;
  eligibilityCriteria?: string | null;
  expensesCovered?: string | null;
  requiredDocuments?: string | null;
  applicationProcess?: string | null;
  interestAndRepayment?: string | null;
  collateralAndCoApplicant?: string | null;
  governmentSchemes?: string | null;
  faqs?: EducationLoanFaqItem[] | null;
  displayOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface EducationLoanPayload {
  loanType: string;
  subtitle?: string;
  overview?: string;
  typesInfo?: string;
  eligibilityCriteria?: string;
  expensesCovered?: string;
  requiredDocuments?: string;
  applicationProcess?: string;
  interestAndRepayment?: string;
  collateralAndCoApplicant?: string;
  governmentSchemes?: string;
  faqs?: EducationLoanFaqItem[];
  displayOrder?: number;
  isPublished?: boolean;
}

export const educationLoanService = {
  async listPublic(): Promise<EducationLoanInfo[]> {
    return apiData<EducationLoanInfo[]>('/public/education-loans');
  },

  async getPublicBySlug(slug: string): Promise<EducationLoanInfo> {
    return apiData<EducationLoanInfo>(
      `/public/education-loans/${encodeURIComponent(slug)}`,
    );
  },

  async listAdmin(): Promise<EducationLoanInfo[]> {
    return apiData<EducationLoanInfo[]>('/admin/education-loans');
  },

  async createAdmin(payload: EducationLoanPayload): Promise<EducationLoanInfo> {
    return apiData<EducationLoanInfo>('/admin/education-loans', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  async updateAdmin(
    id: string,
    payload: Partial<EducationLoanPayload>,
  ): Promise<EducationLoanInfo> {
    return apiData<EducationLoanInfo>(`/admin/education-loans/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(payload),
    });
  },

  async deleteAdmin(id: string): Promise<{ id: string }> {
    return apiData<{ id: string }>(`/admin/education-loans/${id}`, {
      method: 'DELETE',
    });
  },
};
