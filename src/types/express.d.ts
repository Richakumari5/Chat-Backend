import "express-serve-static-core";

declare module "express-serve-static-core" {
  interface Request {
    authUserId?: number;
    authFirebaseUid?: string;
    authProvider: "firebase" | "development";
  }
}
