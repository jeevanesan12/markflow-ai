import { Response } from "express";
import { ValidationErrorDetail } from "./appError";

interface ApiSuccessPayload<T> {
  success: true;
  message: string;
  data: T;
}

interface ApiErrorPayload {
  success: false;
  message: string;
  errors?: ValidationErrorDetail[];
}

export const sendSuccess = <T>(
  res: Response,
  statusCode: number,
  message: string,
  data: T
): Response<ApiSuccessPayload<T>> => {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
};

export const sendError = (
  res: Response,
  statusCode: number,
  message: string,
  errors?: ValidationErrorDetail[]
): Response<ApiErrorPayload> => {
  const payload: ApiErrorPayload = {
    success: false,
    message
  };
  if (errors && errors.length > 0) {
    payload.errors = errors;
  }
  return res.status(statusCode).json(payload);
};
