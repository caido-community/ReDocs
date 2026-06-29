import { ref } from "vue";

import type { AuthConfig, ImportedRequest } from "../types/index.js";
import type { FrontendSDK } from "../types.js";
import { buildProcessedRequests } from "../utils";

import { useReplaySession } from "./useReplaySession";

export const useRequestProcessing = (sdk: FrontendSDK) => {
  const isProcessing = ref(false);
  const processingStep = ref("");

  const replaySession = useReplaySession(sdk);

  const processRequests = async (
    selectedRequests: ImportedRequest[],
    collectionName: string,
    authConfig: AuthConfig,
  ) => {
    isProcessing.value = true;
    processingStep.value = "Processing requests...";

    try {
      const processedRequests = buildProcessedRequests(
        selectedRequests,
        authConfig,
      );

      if (processedRequests.length === 0) {
        sdk.window.showToast("No requests could be processed", {
          variant: "error",
          duration: 5000,
        });
        return;
      }

      processingStep.value = "Creating replay sessions...";
      const createdCount = await replaySession.createReplaySessionsInFrontend(
        processedRequests,
        collectionName,
      );

      sdk.window.showToast(
        `Successfully created ${createdCount} replay sessions!`,
        {
          variant: "success",
          duration: 4000,
        },
      );
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : String(error);
      sdk.window.showToast(`Unexpected error: ${message}`, {
        variant: "error",
        duration: 5000,
      });
      throw error;
    } finally {
      isProcessing.value = false;
      processingStep.value = "";
    }
  };

  return {
    isProcessing,
    processingStep,
    progress: replaySession.progress,
    processRequests,
  };
};
