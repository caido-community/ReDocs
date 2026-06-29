import type { EnvironmentVariable } from "../types/";
import type { FrontendSDK } from "../types.js";

export const useImportRepository = (sdk: FrontendSDK) => {
  const createEnvironmentVariables = async (
    selectedVariables: EnvironmentVariable[],
    environmentName: string,
  ) => {
    return await sdk.backend.createEnvironmentVariables(
      selectedVariables,
      environmentName,
    );
  };

  return {
    createEnvironmentVariables,
  };
};
