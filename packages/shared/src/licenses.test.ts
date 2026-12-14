import test from "node:test";
import assert from "node:assert/strict";
import { validateDerivativeLicense } from "./licenses";
import { AppError } from "./errors";

test("allows MIT parent to be derived with MIT or Apache-2.0", () => {
  assert.doesNotThrow(() =>
    validateDerivativeLicense({
      parentLicenseCode: "MIT",
      parentLicenseAssets: "CC BY 4.0",
      childLicenseCode: "Apache-2.0",
      childLicenseAssets: "CC BY 4.0",
    })
  );
});

test("locks GPL-3.0 parent code to GPL-3.0 derivative", () => {
  assert.throws(
    () =>
      validateDerivativeLicense({
        parentLicenseCode: "GPL-3.0",
        parentLicenseAssets: "CC BY 4.0",
        childLicenseCode: "MIT",
        childLicenseAssets: "CC BY 4.0",
      }),
    (err) => err instanceof AppError && err.code === "VALIDATION_ERROR"
  );

  assert.doesNotThrow(() =>
    validateDerivativeLicense({
      parentLicenseCode: "GPL-3.0",
      parentLicenseAssets: "CC BY 4.0",
      childLicenseCode: "GPL-3.0",
      childLicenseAssets: "CC BY 4.0",
    })
  );
});

test("locks CC BY-SA 4.0 parent assets to CC BY-SA 4.0 derivative", () => {
  assert.throws(
    () =>
      validateDerivativeLicense({
        parentLicenseCode: "MIT",
        parentLicenseAssets: "CC BY-SA 4.0",
        childLicenseCode: "MIT",
        childLicenseAssets: "CC0-1.0",
      }),
    (err) => err instanceof AppError && err.code === "VALIDATION_ERROR"
  );
});
