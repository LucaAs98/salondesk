"use client";

import * as React from "react";
import { Combobox } from "@base-ui/react/combobox";
import { CheckIcon, ChevronDownIcon, SearchIcon, XIcon } from "lucide-react";
import { cn } from "cn";

export interface SearchableSelectOption {
  value: string;
  label: string;
  description?: string;
  keywords?: string[];
}

interface CommonProps {
  id?: string;
  name?: string;
  options: SearchableSelectOption[];
  placeholder?: string;
  emptyMessage?: string;
  disabled?: boolean;
  className?: string;
  size?: "sm" | "default";
}

interface SingleSelectProps extends CommonProps {
  multiple?: false;
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (value: string | null) => void;
}

interface MultipleSelectProps extends CommonProps {
  multiple: true;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
}

export type SearchableSelectProps = SingleSelectProps | MultipleSelectProps;

const sizeClasses = {
  sm: "min-h-8 text-xs",
  default: "min-h-9 text-sm",
};

function normalize(text: string): string {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function filterOption(option: SearchableSelectOption, query: string): boolean {
  const tokens = normalize(query).split(/\s+/).filter(Boolean);
  if (tokens.length === 0) {
    return true;
  }
  const haystack = normalize(
    [option.label, option.description, ...(option.keywords ?? [])]
      .filter(Boolean)
      .join(" ")
  );
  const compact = haystack.replace(/\s+/g, "");
  return tokens.every(
    (token) => haystack.includes(token) || compact.includes(token)
  );
}

function itemToStringLabel(option: SearchableSelectOption): string {
  return option.label;
}

function itemToStringValue(option: SearchableSelectOption): string {
  return option.value;
}

function isItemEqualToValue(
  item: SearchableSelectOption,
  value: SearchableSelectOption
): boolean {
  return item.value === value.value;
}

function findOption(
  options: SearchableSelectOption[],
  value: string | null | undefined
): SearchableSelectOption | null {
  if (value == null) {
    return null;
  }
  return options.find((option) => option.value === value) ?? null;
}

function SelectPopup({ emptyMessage }: { emptyMessage: string }) {
  return (
    <Combobox.Portal>
      <Combobox.Positioner
        side="bottom"
        sideOffset={4}
        align="start"
        className="isolate z-50"
      >
        <Combobox.Popup className="max-h-[min(var(--available-height),18rem)] w-(--anchor-width) min-w-48 max-w-(--available-width) origin-(--transform-origin) overflow-y-auto overscroll-contain rounded-lg bg-popover p-1 text-popover-foreground shadow-md ring-1 ring-foreground/10 outline-hidden duration-100 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
          <Combobox.Empty>
            <p className="px-2 py-3 text-center text-xs text-muted-foreground">
              {emptyMessage}
            </p>
          </Combobox.Empty>
          <Combobox.List>
            {(option: SearchableSelectOption) => (
              <Combobox.Item
                key={option.value}
                value={option}
                className="grid cursor-default grid-cols-[1rem_minmax(0,1fr)] items-start gap-2 rounded-md px-2 py-2 text-sm outline-hidden select-none data-highlighted:bg-accent data-highlighted:text-accent-foreground"
              >
                <Combobox.ItemIndicator className="pointer-events-none col-start-1 mt-0.5 flex size-4 items-center justify-center">
                  <CheckIcon className="size-3.5" />
                </Combobox.ItemIndicator>
                <span className="col-start-2 min-w-0">
                  <span className="block truncate font-medium">
                    {option.label}
                  </span>
                  {option.description ? (
                    <span className="block truncate text-xs font-normal text-muted-foreground">
                      {option.description}
                    </span>
                  ) : null}
                </span>
              </Combobox.Item>
            )}
          </Combobox.List>
        </Combobox.Popup>
      </Combobox.Positioner>
    </Combobox.Portal>
  );
}

function ControlButtons() {
  return (
    <>
      <Combobox.Clear className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground">
        <XIcon className="size-3.5" />
        <span className="sr-only">Cancella selezione</span>
      </Combobox.Clear>
      <Combobox.Trigger className="flex size-5 shrink-0 items-center justify-center rounded text-muted-foreground transition-colors hover:text-foreground">
        <ChevronDownIcon className="size-3.5" />
      </Combobox.Trigger>
    </>
  );
}

const inputGroupClassName =
  "flex w-full cursor-text items-center gap-1.5 rounded-lg border border-input bg-background pr-1 pl-2 outline-hidden transition-colors focus-within:border-ring focus-within:ring-3 focus-within:ring-ring/50 data-disabled:cursor-not-allowed data-disabled:opacity-50";

function SingleSearchableSelect({
  id,
  name,
  options,
  placeholder = "Seleziona...",
  emptyMessage = "Nessun risultato",
  disabled = false,
  className,
  size = "default",
  value,
  defaultValue,
  onValueChange,
}: SingleSelectProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;

  const selected =
    value !== undefined ? findOption(options, value) : undefined;
  const initial =
    value === undefined ? findOption(options, defaultValue) : undefined;

  return (
    <Combobox.Root
      items={options}
      name={name}
      disabled={disabled}
      filter={filterOption}
      itemToStringLabel={itemToStringLabel}
      itemToStringValue={itemToStringValue}
      isItemEqualToValue={isItemEqualToValue}
      value={selected}
      defaultValue={initial}
      onValueChange={(next) => onValueChange?.(next ? next.value : null)}
    >
      <Combobox.InputGroup
        className={cn(inputGroupClassName, sizeClasses[size], className)}
      >
        <SearchIcon className="size-3.5 shrink-0 text-muted-foreground" />
        <Combobox.Input
          id={inputId}
          placeholder={placeholder}
          disabled={disabled}
          className="min-w-0 flex-1 bg-transparent py-1.5 outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed"
        />
        <ControlButtons />
      </Combobox.InputGroup>
      <SelectPopup emptyMessage={emptyMessage} />
    </Combobox.Root>
  );
}

function MultipleSearchableSelect({
  id,
  name,
  options,
  placeholder = "Seleziona...",
  emptyMessage = "Nessun risultato",
  disabled = false,
  className,
  size = "default",
  value,
  defaultValue,
  onValueChange,
}: MultipleSelectProps) {
  const generatedId = React.useId();
  const inputId = id ?? generatedId;

  const selected =
    value !== undefined
      ? value
          .map((item) => findOption(options, item))
          .filter((option): option is SearchableSelectOption => option !== null)
      : undefined;
  const initial =
    value === undefined
      ? (defaultValue ?? [])
          .map((item) => findOption(options, item))
          .filter((option): option is SearchableSelectOption => option !== null)
      : undefined;

  return (
    <Combobox.Root
      multiple
      items={options}
      name={name}
      disabled={disabled}
      filter={filterOption}
      itemToStringLabel={itemToStringLabel}
      itemToStringValue={itemToStringValue}
      isItemEqualToValue={isItemEqualToValue}
      value={selected}
      defaultValue={initial}
      onValueChange={(next) => onValueChange?.(next.map((item) => item.value))}
      onOpenChange={(open, eventDetails) => {
        if (!open && eventDetails.reason === "item-press") {
          eventDetails.cancel();
        }
      }}
    >
      <Combobox.InputGroup
        className={cn(
          inputGroupClassName,
          "flex-wrap py-1",
          sizeClasses[size],
          className
        )}
      >
        <Combobox.Value>
          {(selectedOptions: SearchableSelectOption[]) => (
            <Combobox.Chips className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
              {selectedOptions.map((option) => (
                <Combobox.Chip
                  key={option.value}
                  className="flex max-w-full items-center gap-1 rounded-md bg-muted py-0.5 pr-1 pl-2 text-xs font-medium outline-hidden focus-within:ring-2 focus-within:ring-ring/50"
                >
                  <span className="truncate">{option.label}</span>
                  <Combobox.ChipRemove
                    className="rounded p-0.5 text-muted-foreground hover:bg-background hover:text-foreground"
                    aria-label={`Rimuovi ${option.label}`}
                  >
                    <XIcon className="size-3" />
                  </Combobox.ChipRemove>
                </Combobox.Chip>
              ))}
              <Combobox.Input
                id={inputId}
                placeholder={
                  selectedOptions.length === 0 ? placeholder : undefined
                }
                disabled={disabled}
                className="h-6 min-w-24 flex-1 bg-transparent outline-hidden placeholder:text-muted-foreground disabled:cursor-not-allowed"
              />
            </Combobox.Chips>
          )}
        </Combobox.Value>
        <ControlButtons />
      </Combobox.InputGroup>
      <SelectPopup emptyMessage={emptyMessage} />
    </Combobox.Root>
  );
}

export function SearchableSelect(props: SearchableSelectProps) {
  if (props.multiple) {
    return <MultipleSearchableSelect {...props} />;
  }
  return <SingleSearchableSelect {...props} />;
}
