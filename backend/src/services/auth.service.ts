import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import { User, Workspace } from "../models";
import { USER_ROLES, UserRole } from "../types/auth.types";
import { AppError } from "../utils/appError";

interface RegisterInput {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  workspaceName: string;
  role?: UserRole;
}

interface LoginInput {
  email: string;
  password: string;
}

const slugifyWorkspace = (name: string): string => {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  const suffix = Math.random().toString(36).slice(2, 7);
  return `${base || "workspace"}-${suffix}`;
};

export const signAccessToken = (payload: {
  userId: string;
  email: string;
  role: UserRole;
  workspaceId: string;
}): string => {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"]
  };
  return jwt.sign(payload, env.jwtSecret, options);
};

const formatUserResponse = (user: {
  _id: { toString(): string };
  firstName: string;
  lastName: string;
  email: string;
  role: UserRole;
  workspaceId: { toString(): string };
  isActive: boolean;
  lastLoginAt?: Date;
  createdAt: Date;
}) => ({
  id: user._id.toString(),
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  role: user.role,
  workspaceId: user.workspaceId.toString(),
  isActive: user.isActive,
  lastLoginAt: user.lastLoginAt,
  createdAt: user.createdAt
});

export const registerUser = async (input: RegisterInput) => {
  const existingUser = await User.findOne({ email: input.email.toLowerCase() });
  if (existingUser) {
    throw new AppError("An account with this email already exists", 409);
  }

  const workspace = await Workspace.create({
    name: input.workspaceName,
    slug: slugifyWorkspace(input.workspaceName)
  });

  try {
    const assignedRole = input.role ?? USER_ROLES.ADMIN;

    const user = await User.create({
      firstName: input.firstName,
      lastName: input.lastName,
      email: input.email.toLowerCase(),
      password: input.password,
      role: assignedRole,
      workspaceId: workspace._id
    });

    workspace.ownerId = user._id;
    await workspace.save();

    const token = signAccessToken({
      userId: user._id.toString(),
      email: user.email,
      role: user.role,
      workspaceId: workspace._id.toString()
    });

    return {
      token,
      user: formatUserResponse(user),
      workspace: {
        id: workspace._id.toString(),
        name: workspace.name,
        slug: workspace.slug,
        plan: workspace.plan
      }
    };
  } catch (error) {
    await Workspace.findByIdAndDelete(workspace._id);
    throw error;
  }
};

export const loginUser = async (input: LoginInput) => {
  const user = await User.findOne({ email: input.email.toLowerCase() }).select(
    "+password"
  );

  if (!user) {
    throw new AppError("Invalid email or password", 401);
  }

  if (!user.isActive) {
    throw new AppError("This user account has been deactivated", 403);
  }

  const isPasswordValid = await user.comparePassword(input.password);
  if (!isPasswordValid) {
    throw new AppError("Invalid email or password", 401);
  }

  user.lastLoginAt = new Date();
  await user.save();

  const workspace = await Workspace.findById(user.workspaceId);

  const token = signAccessToken({
    userId: user._id.toString(),
    email: user.email,
    role: user.role,
    workspaceId: user.workspaceId.toString()
  });

  return {
    token,
    user: formatUserResponse(user),
    workspace: workspace
      ? {
          id: workspace._id.toString(),
          name: workspace.name,
          slug: workspace.slug,
          plan: workspace.plan
        }
      : null
  };
};

export const getCurrentUserProfile = async (userId: string) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError("User not found", 404);
  }

  const workspace = await Workspace.findById(user.workspaceId);

  return {
    user: formatUserResponse(user),
    workspace: workspace
      ? {
          id: workspace._id.toString(),
          name: workspace.name,
          slug: workspace.slug,
          plan: workspace.plan,
          settings: workspace.settings
        }
      : null
  };
};
