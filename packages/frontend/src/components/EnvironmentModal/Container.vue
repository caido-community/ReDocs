<script setup lang="ts">
import Button from "primevue/button";
import Card from "primevue/card";
import Checkbox from "primevue/checkbox";
import Column from "primevue/column";
import DataTable from "primevue/datatable";
import Dialog from "primevue/dialog";
import Dropdown from "primevue/dropdown";
import InputText from "primevue/inputtext";
import { computed } from "vue";

import type { EnvironmentVariable } from "../../types/index";

import { useEnvironmentTable } from "./useEnvironmentTable";

const { visible, variables, environmentName } = defineProps<{
  visible: boolean;
  variables: EnvironmentVariable[];
  environmentName: string;
}>();

const emit = defineEmits<{
  "update:visible": [value: boolean];
  "variables-selected": [
    selectedVariables: EnvironmentVariable[],
    environmentName: string,
  ];
  "selection-cancelled": [];
}>();

const table = useEnvironmentTable(
  () => variables,
  () => environmentName,
  (selected, envName) => emit("variables-selected", selected, envName),
  () => emit("selection-cancelled"),
  () => emit("update:visible", false),
);

const dialogVisible = computed({
  get: () => visible,
  set: (value: boolean) => emit("update:visible", value),
});

const variableTypeOptions = [
  { label: "Plain Text", value: "plain" },
  { label: "Secret", value: "secret" },
];

const tableRows = computed(() => {
  const refOrArray = table.tableData;
  const value =
    typeof refOrArray === "object" &&
    refOrArray !== null &&
    "value" in refOrArray
      ? (refOrArray as { value: unknown }).value
      : refOrArray;
  return Array.isArray(value) ? value : [];
});

const unwrap = (r: unknown): boolean => {
  if (r !== undefined && r !== null && typeof r === "object" && "value" in r) {
    return (r as { value: boolean }).value;
  }
  return Boolean(r);
};

const selectAllChecked = computed({
  get: () => unwrap(table.selectAll),
  set: (v: boolean) => {
    const ref = table.selectAll as { value: boolean };
    if (ref !== undefined && ref !== null && "value" in ref) {
      ref.value = v;
    }
  },
});

const isContinueDisabledValue = computed(() =>
  unwrap(table.isContinueDisabled),
);

const selectedCountValue = computed(() => {
  const v = table.selectedCount;
  if (typeof v === "number") return v;
  if (v !== undefined && v !== null && typeof v === "object" && "value" in v) {
    const val = (v as { value: number }).value;
    return typeof val === "number" ? val : 0;
  }
  return 0;
});

const totalCountValue = computed(() => {
  const v = table.totalCount;
  if (typeof v === "number") return v;
  if (v !== undefined && v !== null && typeof v === "object" && "value" in v) {
    const val = (v as { value: number }).value;
    return typeof val === "number" ? val : 0;
  }
  return 0;
});
</script>

<template>
  <Dialog
    :visible="dialogVisible"
    :modal="true"
    :closable="true"
    :draggable="false"
    class="environment-selection-modal w-11/12 max-w-250 max-h-4/5"
    :breakpoints="{ '960px': '98vw' }"
    @update:visible="dialogVisible = $event"
  >
    <template #header>
      <div class="flex items-center gap-3">
        <i class="fas fa-cogs text-title text-fg-secondary"></i>
        <span class="text-heading font-bold">Select Variables to Import</span>
      </div>
    </template>

    <div class="flex flex-col gap-6">
      <Card>
        <template #content>
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-3">
              <i class="fas fa-layer-group text-fg-secondary"></i>
              <div>
                <h3 class="font-bold text-fg-strong">
                  {{ environmentName }}
                </h3>
                <p class="text-caption font-medium text-fg-muted">
                  {{ totalCountValue }} environment variables found
                </p>
              </div>
            </div>

            <div class="text-right">
              <p class="text-caption font-medium text-fg-strong">
                {{ selectedCountValue }} of {{ totalCountValue }} selected
              </p>
            </div>
          </div>
        </template>
      </Card>

      <Card>
        <template #title>
          <div class="flex items-center justify-between">
            <div class="flex items-center gap-2">
              <i class="fas fa-table text-fg-secondary"></i>
              <span>Available Variables</span>
            </div>

            <div class="flex items-center gap-2">
              <Checkbox
                v-model="selectAllChecked"
                binary
                class="select-all-checkbox"
              />
              <label
                class="text-caption font-medium text-fg-strong cursor-pointer"
                @click="table.toggleSelectAll()"
              >
                {{ selectAllChecked ? "Unselect All" : "Select All" }}
              </label>
            </div>
          </div>
        </template>
        <template #content>
          <div class="rounded overflow-hidden border border-line-default">
            <DataTable
              :value="tableRows"
              data-key="id"
              scrollable
              scroll-height="400px"
              :rows="50"
              class="variable-selection-table [&_th]:border-t-0!"
              striped-rows
              size="small"
            >
              <Column header="" class="w-15">
                <template #body="{ data }">
                  <div v-if="data" class="flex justify-center" @click.stop>
                    <Checkbox
                      :model-value="data.selected"
                      binary
                      @update:model-value="
                        (value) => table.handleVariableSelection(data.id, value)
                      "
                    />
                  </div>
                </template>
              </Column>

              <Column header="Variable Name" class="min-w-50">
                <template #body="{ data }">
                  <div
                    v-if="data"
                    class="cursor-pointer"
                    @click="table.handleRowClick(data)"
                  >
                    <InputText
                      :model-value="data.key"
                      class="w-full"
                      size="small"
                      @update:model-value="
                        (value) => table.updateVariable(data.id, 'key', value)
                      "
                      @click.stop
                    />
                  </div>
                </template>
              </Column>

              <Column header="Value" class="min-w-64">
                <template #body="{ data }">
                  <div
                    v-if="data"
                    class="cursor-pointer"
                    @click="table.handleRowClick(data)"
                  >
                    <InputText
                      :model-value="data.value"
                      :type="data.isSecret ? 'password' : 'text'"
                      class="w-full"
                      size="small"
                      placeholder="Enter variable value..."
                      @update:model-value="
                        (value) => table.updateVariable(data.id, 'value', value)
                      "
                      @click.stop
                    />
                  </div>
                </template>
              </Column>

              <Column header="Type" class="w-35">
                <template #body="{ data }">
                  <div
                    v-if="data"
                    class="cursor-pointer"
                    @click="table.handleRowClick(data)"
                  >
                    <Dropdown
                      :model-value="data.isSecret ? 'secret' : 'plain'"
                      :options="variableTypeOptions"
                      option-label="label"
                      option-value="value"
                      class="w-full"
                      size="small"
                      @update:model-value="
                        (value) => table.handleSecretTypeChange(data.id, value)
                      "
                      @click.stop
                    />
                  </div>
                </template>
              </Column>

              <Column header="Status" class="w-25">
                <template #body="{ data }">
                  <div
                    v-if="data"
                    class="cursor-pointer"
                    @click="table.handleRowClick(data)"
                  >
                    <div class="flex items-center gap-2">
                      <i
                        :class="
                          data.enabled
                            ? 'fas fa-check-circle text-fg-success'
                            : 'fas fa-times-circle text-fg-subtle'
                        "
                      ></i>
                      <span
                        :class="
                          data.enabled ? 'text-fg-success' : 'text-fg-muted'
                        "
                        class="text-caption font-medium"
                      >
                        {{ data.enabled ? "Enabled" : "Disabled" }}
                      </span>
                    </div>
                  </div>
                </template>
              </Column>
            </DataTable>
          </div>
        </template>
      </Card>
    </div>

    <template #footer>
      <div class="flex justify-between items-center px-6 py-4">
        <span class="text-caption text-fg-muted pr-4">
          {{ selectedCountValue }} variables will be imported into:
          <span class="text-fg-secondary font-mono"
            >[ReDocs]-{{ environmentName }}</span
          >
        </span>

        <div class="flex items-center gap-4">
          <Button
            label="Cancel Import"
            severity="contrast"
            class="flex items-center gap-2"
            @click="table.handleCancel"
          >
            <template #icon><i class="fas fa-times"></i></template>
          </Button>

          <Button
            :label="`Import ${selectedCountValue} Variables`"
            :disabled="isContinueDisabledValue"
            class="flex items-center gap-2"
            @click="table.handleContinue"
          >
            <template #icon><i class="fas fa-check"></i></template>
          </Button>
        </div>
      </div>
    </template>
  </Dialog>
</template>
