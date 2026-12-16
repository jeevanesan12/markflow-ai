import {
  ApiSuccessResponse,
  BrandProfile,
  BrandProfilePayload
} from "../types";
import { apiClient } from "./api";

export const listBrandsRequest = async (): Promise<BrandProfile[]> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{ brands: BrandProfile[] }>
  >("/brands");
  return response.data.data.brands;
};

export const getBrandRequest = async (id: string): Promise<BrandProfile> => {
  const response = await apiClient.get<
    ApiSuccessResponse<{ brand: BrandProfile }>
  >(`/brands/${id}`);
  return response.data.data.brand;
};

export const createBrandRequest = async (
  payload: BrandProfilePayload
): Promise<BrandProfile> => {
  const response = await apiClient.post<
    ApiSuccessResponse<{ brand: BrandProfile }>
  >("/brands", payload);
  return response.data.data.brand;
};

export const updateBrandRequest = async (
  id: string,
  payload: Partial<BrandProfilePayload>
): Promise<BrandProfile> => {
  const response = await apiClient.put<
    ApiSuccessResponse<{ brand: BrandProfile }>
  >(`/brands/${id}`, payload);
  return response.data.data.brand;
};

export const deleteBrandRequest = async (id: string): Promise<void> => {
  await apiClient.delete(`/brands/${id}`);
};
