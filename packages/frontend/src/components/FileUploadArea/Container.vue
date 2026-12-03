<script setup lang="ts">
import FileUpload from "primevue/fileupload";
import { computed } from "vue";

import { useSDK } from "../../plugins/sdk";
import type { ImportResult } from "../../types/index";

import { supportedFormats, useFileUpload } from "./useFileUpload";

const { disabled = false } = defineProps<{
  disabled?: boolean;
}>();

const emit = defineEmits<{
  "import-success": [result: ImportResult, fileName?: string];
  "import-error": [error: string];
}>();

const sdk = useSDK();

const upload = useFileUpload(
  sdk,
  () => disabled,
  (result, fileName) =>
    emit("import-success", result as ImportResult, fileName),
  (error) => emit("import-error", error),
);

const isDragOver = computed(() => upload.isDragOver());
</script>

<template>
  <div class="w-full h-full">
    <div
      class="relative w-full h-full border-2 border-dashed border-line-default rounded cursor-pointer transition-all duration-200 bg-surface-subtle"
      :class="{
        'border-line-primary bg-surface-primary scale-102': isDragOver,
        'border-line-primary bg-surface-primary': upload.isUploading.value,
        'opacity-50 cursor-not-allowed': disabled,
      }"
      @dragenter="upload.onDragEnter"
      @dragleave="upload.onDragLeave"
      @dragover="upload.onDragOver"
      @drop="upload.onDrop"
      @click="upload.openFilePicker"
    >
      <div
        v-if="!upload.isUploading.value"
        class="flex flex-col items-center justify-center h-full p-8 text-center"
      >
        <div class="mb-6 opacity-90">
          <i class="fas fa-cloud-upload-alt icon-message text-fg-secondary"></i>
        </div>

        <div class="max-w-xl w-full">
          <h3 class="text-3xl font-bold text-fg-strong mb-4">
            Import Your API Documentation
          </h3>
          <p class="text-title text-fg-default mb-6 font-medium">
            Drag and drop your file here, or click to browse
          </p>

          <div class="text-left mb-6">
            <div class="flex items-center gap-2 mb-3">
              <i class="fas fa-file-code text-fg-secondary"></i>
              <p class="text-heading font-bold text-fg-strong">
                Supported formats:
              </p>
            </div>
            <div class="flex flex-col gap-3">
              <div
                v-for="format in supportedFormats"
                :key="format"
                class="flex items-center gap-3 text-fg-strong p-3 rounded bg-surface-raised border border-line-subtle transition-all hover:bg-surface-hover hover:border-line-default hover:-translate-y-0.5"
              >
                <i class="fas fa-check text-fg-secondary"></i>
                <span class="text-body font-medium">{{ format }}</span>
              </div>
            </div>
          </div>

          <FileUpload
            mode="basic"
            name="importFile"
            accept=".json,.yaml,.yml"
            :multiple="false"
            :auto="false"
            choose-label="Choose File"
            class="upload-file-input"
            :pt="{
              chooseButton: {
                class:
                  'bg-fill-primary text-fg-on-primary px-8 py-4 text-heading font-bold rounded hover:bg-fill-primary-hover transition-colors cursor-pointer',
              },
            }"
            @select="upload.onFileSelect"
          />
        </div>
      </div>

      <div v-else class="flex items-center justify-center h-full p-6">
        <div class="text-center max-w-md">
          <i class="fas fa-file-import icon-message text-fg-secondary mb-4"></i>
          <h3 class="text-heading font-bold text-fg-strong mb-2">
            Processing {{ upload.selectedFile.value?.name }}
          </h3>
          <p class="text-fg-default mb-4 font-medium">
            Reading and parsing file...
          </p>
        </div>
      </div>
    </div>
  </div>
</template>
