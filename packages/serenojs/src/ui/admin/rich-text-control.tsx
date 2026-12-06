"use client";

import "@github/markdown-toolbar-element";

import { createElement, useEffect, useRef, useState } from "react";

import type { FieldDef } from "../../core/types.js";
import { FieldWrapper } from "../field-wrapper.js";
import { MarkdownPreview } from "../markdown-preview.js";
import { Text } from "../text.js";
import {
  BoldIcon,
  HeaderIcon,
  ItalicIcon,
  LinkIcon,
  OrderedListIcon,
  QuoteIcon,
  TaskListIcon,
  UnorderedListIcon,
} from "./rich-text-icons.js";
import { useI18n } from "./i18n.js";

const TOOLBAR_BUTTONS = [
  { tag: "md-header", label: "richtext.header", icon: HeaderIcon },
  { tag: "md-bold", label: "richtext.bold", icon: BoldIcon },
  { tag: "md-italic", label: "richtext.italic", icon: ItalicIcon },
  { tag: "md-quote", label: "richtext.quote", icon: QuoteIcon },
  { tag: "md-link", label: "richtext.link", icon: LinkIcon },
  {
    tag: "md-unordered-list",
    label: "richtext.unorderedList",
    icon: UnorderedListIcon,
  },
  {
    tag: "md-ordered-list",
    label: "richtext.orderedList",
    icon: OrderedListIcon,
  },
  { tag: "md-task-list", label: "richtext.taskList", icon: TaskListIcon },
] as const;

export type RichTextControlProps = {
  field: FieldDef;
  id: string;
  value: string;
  error?: string | undefined;
  disabled?: boolean | undefined;
  onChange: (value: string) => void;
};

/**
 * Markdown editor with Write/Preview tabs and the GitHub markdown-toolbar
 * custom elements on the right.
 */
export const RichTextControl = ({
  field,
  id,
  value,
  error,
  disabled,
  onChange,
}: RichTextControlProps) => {
  const { t } = useI18n();
  const [tab, setTab] = useState<"write" | "preview">("write");
  const toolbarRef = useRef<HTMLElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    toolbarRef.current?.setAttribute("for", id);
  }, [id]);

  return (
    <FieldWrapper
      label={field.label}
      htmlFor={id}
      required={field.required}
      help={field.help}
      error={error}
    >
      <div
        className={`overflow-hidden rounded-md border bg-white focus-within:border-gray-900 focus-within:ring-1 focus-within:ring-gray-900 ${
          error ? "border-red-400" : "border-gray-300"
        } ${disabled ? "pointer-events-none opacity-60" : ""}`}
        onClick={() => {
          const element = textareaRef.current;
          if (element && element.value !== value) onChange(element.value);
        }}
        onKeyUp={() => {
          const element = textareaRef.current;
          if (element && element.value !== value) onChange(element.value);
        }}
      >
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-200 bg-gray-50 px-2 py-1">
          <div
            className="flex items-center gap-1"
            role="group"
            aria-label={t("richtext.tabs")}
          >
            {(["write", "preview"] as const).map((name) => {
              const active = tab === name;
              return (
                <button
                  key={name}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTab(name)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                    active
                      ? "bg-white text-gray-900 shadow-sm"
                      : "text-gray-500 hover:text-gray-900"
                  }`}
                >
                  {t(`richtext.${name}`)}
                </button>
              );
            })}
          </div>

          <div
            className={`min-w-0 ${
              tab === "preview" ? "pointer-events-none opacity-40" : ""
            }`}
            aria-hidden={tab === "preview"}
            inert={tab === "preview" ? true : undefined}
          >
            {createElement(
              "markdown-toolbar",
              {
                ref: toolbarRef,
                className: "px-1",
              },
              TOOLBAR_BUTTONS.map((button) =>
                createElement(
                  button.tag,
                  {
                    key: button.tag,
                    role: "button",
                    "aria-label": t(button.label),
                    title: t(button.label),
                  },
                  createElement(button.icon),
                ),
              ),
            )}
          </div>
        </div>

        {tab === "write" ? (
          <textarea
            ref={textareaRef}
            id={id}
            rows={10}
            value={value}
            disabled={disabled}
            aria-invalid={Boolean(error)}
            placeholder={field.placeholder}
            onInput={(event) => onChange(event.currentTarget.value)}
            className="w-full resize-y border-0 bg-white px-3 py-2.5 font-mono text-[13px] leading-6 text-gray-900 outline-none placeholder:text-gray-400 disabled:bg-gray-50 disabled:text-gray-500"
          />
        ) : (
          <div className="min-h-[15rem] bg-white px-4 py-3 text-sm text-gray-800">
            <MarkdownPreview value={value} />
            {value.trim() ? null : (
              <Text size="caption" className="text-gray-400">
                {t("richtext.previewEmpty")}
              </Text>
            )}
          </div>
        )}
      </div>
    </FieldWrapper>
  );
};
