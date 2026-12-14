import { AppError } from "./errors";

/**
 * Enforces copyleft license inheritance for derivative works:
 * - GPL-3.0 parent code requires GPL-3.0 derivative code
 * - CC BY-SA 4.0 parent assets require CC BY-SA 4.0 derivative assets
 */
export function validateDerivativeLicense(params: {
  parentLicenseCode: string;
  parentLicenseAssets: string;
  childLicenseCode: string;
  childLicenseAssets: string;
}): void {
  if (
    params.parentLicenseCode === "GPL-3.0" &&
    params.childLicenseCode !== "GPL-3.0"
  ) {
    throw AppError.validation(
      "原作代码采用 GPL-3.0 协议，衍生作品代码必须保持 GPL-3.0"
    );
  }

  if (
    params.parentLicenseAssets === "CC BY-SA 4.0" &&
    params.childLicenseAssets !== "CC BY-SA 4.0"
  ) {
    throw AppError.validation(
      "原作素材采用 CC BY-SA 4.0 协议，衍生作品素材必须保持 CC BY-SA 4.0"
    );
  }
}
