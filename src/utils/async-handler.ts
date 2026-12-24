import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ParamsDictionary } from "express-serve-static-core";
import type { ParsedQs } from "qs";

type AsyncRequestHandler<P extends ParamsDictionary, ResBody, ReqBody, ReqQuery> = (
  request: Request<P, ResBody, ReqBody, ReqQuery>,
  response: Response<ResBody>,
  next: NextFunction,
) => Promise<void>;

export function asyncHandler<
  P extends ParamsDictionary = ParamsDictionary,
  ResBody = unknown,
  ReqBody = unknown,
  ReqQuery = ParsedQs,
>(
  handler: AsyncRequestHandler<P, ResBody, ReqBody, ReqQuery>,
): RequestHandler<P, ResBody, ReqBody, ReqQuery> {
  return (request, response, next) => {
    void handler(request, response, next).catch(next);
  };
}
