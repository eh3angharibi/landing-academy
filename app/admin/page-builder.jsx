import { useState } from "react";
import { flushSync } from "react-dom";
import {
  ArrowDown, ArrowUp, FileText, FolderTree, ImageIcon, Link as LinkIcon, List, Newspaper,
  Plus, Quote, Text, Trash2, UsersRound,
} from "lucide-react";
import { blockFields, sections } from "../../content/schema";
import {
  blockLimit, blockTypes, linkOptions, media, menuSlots, pageBranch, pageDepth,
  pageLimit, pagePath, slugFromTitle,
} from "../../content/structure";
import { Field } from "./field";
import styles from "./panel.module.css";

const icons = { text: Text, image: ImageIcon, quote: Quote, link: LinkIcon, news: Newspaper, services: List, about: UsersRound };
const inherited = {
  about: "متن «درباره مرکز» از بخش درباره ما و تماس نمایش داده می‌شود.",
  services: "عنوان، فهرست و توضیحات خدمات از میز خدمت به‌روز می‌شود.",
  news: "سه خبر اول آرشیو همراه با پیوند آرشیو نمایش داده می‌شوند.",
};

function Tree({ pages, parent = "", selected, onSelect }) {
  const children = pages.filter((page) => page.parent === parent);
  if (!children.length) return null;
  return (
    <ul>
      {children.map((page) => (
        <li key={page.id}>
          <button type="button" aria-current={page === selected ? "true" : undefined} onClick={() => onSelect(pages.indexOf(page))}>
            <FileText size={16} aria-hidden="true" />
            {page.title || "صفحه تازه"}
          </button>
          <Tree pages={pages} parent={page.id} selected={selected} onSelect={onSelect} />
        </li>
      ))}
    </ul>
  );
}

function MoveButtons({ noun, first, last, move }) {
  return (
    <>
      <button type="button" aria-label={`انتقال ${noun} به بالا`} disabled={first} onClick={() => move(-1)}><ArrowUp size={16} /></button>
      <button type="button" aria-label={`انتقال ${noun} به پایین`} disabled={last} onClick={() => move(1)}><ArrowDown size={16} /></button>
    </>
  );
}

function Blocks({ page, site, onChange, invalidPath }) {
  const { blocks } = page;
  const targets = linkOptions(site).filter(({ id }) => id !== page.id);
  function add(type) {
    const block = { type };
    if (type === "image") block.image = Object.keys(media)[0];
    if (type === "link") block.target = "home";
    onChange([...blocks, block]);
  }

  function move(index, offset) {
    const next = [...blocks];
    const [block] = next.splice(index, 1);
    next.splice(index + offset, 0, block);
    onChange(next);
  }

  return (
    <div className={styles.blocks}>
      <h3>محتوای صفحه</h3>
      {blocks.map((block, index) => {
        const Icon = icons[block.type];
        const position = (index + 1).toLocaleString("fa-IR");
        return (
          <div className={styles.block} key={index}>
            <div className={styles.blockHeader}>
              <h4><Icon size={17} aria-hidden="true" />{blockTypes[block.type]}</h4>
              <div className={styles.iconTools}>
                <MoveButtons noun={`بخش ${position}`} first={index === 0} last={index === blocks.length - 1} move={(offset) => move(index, offset)} />
                <button type="button" aria-label={`حذف بخش ${position}`} onClick={() => onChange(blocks.filter((_, i) => i !== index))}><Trash2 size={16} /></button>
              </div>
            </div>
            {inherited[block.type] && <p>{inherited[block.type]}</p>}
            {Object.entries(blockFields[block.type]).map(([key, config]) => {
              const path = `blocks.${index}.${key}`;
              let field = config;
              if (key === "target") {
                const choices = { "": "انتخاب مقصد" };
                for (const target of targets) choices[target.id] = target.title || "صفحه تازه";
                field = { ...config, choices };
              }
              const value = block[key] ?? "";
              return (
                <Field key={key} path={path} field={field} invalid={invalidPath === path}
                  value={field.choices && !Object.hasOwn(field.choices, value) ? "" : value}
                  onChange={(_, next) => onChange(blocks.map((entry, i) => i === index ? { ...entry, [key]: next } : entry))} />
              );
            })}
          </div>
        );
      })}
      {blocks.length < blockLimit ? (
        <div className={styles.palette}>
          <h4>افزودن بخش</h4>
          {Object.entries(blockTypes).map(([type, label]) => {
            const Icon = icons[type];
            return (
              <button type="button" key={type} className={styles.secondary} onClick={() => add(type)}>
                <Icon size={16} aria-hidden="true" />{label}
              </button>
            );
          })}
        </div>
      ) : <p>هر صفحه حداکثر ۲۰ بخش دارد.</p>}
    </div>
  );
}

export function PageBuilder({ site, selected, onSelect, onChange, busy, invalidPath }) {
  const { pages } = site;
  const page = pages[selected];
  const [confirmDelete, setConfirmDelete] = useState(null);
  const siblings = page ? pages.filter((entry) => entry.parent === page.parent) : [];
  const position = siblings.indexOf(page);
  const hasChildren = page && pages.some((entry) => entry.parent === page.id);
  const atLimit = pages.length >= pageLimit;
  const parents = { "": "سطح اول" };
  for (const candidate of pages) {
    const branch = pageBranch(pages, candidate);
    if (branch.length < pageDepth && !branch.includes(page)) {
      parents[candidate.id] = branch.map((entry) => entry.title || "صفحه تازه").join(" / ");
    }
  }
  const slots = { "": "فقط نقشه سایت", append: "افزودن به منوی اصلی" };
  for (const { hash, label } of menuSlots(site.navigation)) {
    if (!pages.some((entry) => entry !== page && entry.menu === hash)) slots[hash] = `اتصال به «${label}»`;
  }

  function addPage(parent) {
    const item = {
      id: "page-" + crypto.randomUUID().replaceAll("-", ""), title: "", slug: "", summary: "",
      parent, menu: "", blocks: [{ type: "text", heading: "", text: "" }],
    };
    flushSync(() => onChange([...pages, item], pages.length));
    setConfirmDelete(null);
    document.getElementById("field-title")?.focus();
  }

  function changePage(key, value) {
    onChange(pages.map((entry) => entry === page ? { ...entry, [key]: value } : entry), selected);
    setConfirmDelete(null);
  }

  function movePage(offset) {
    const target = pages.indexOf(siblings[position + offset]);
    const next = [...pages];
    [next[target], next[selected]] = [page, pages[target]];
    onChange(next, target);
  }

  return (
    <fieldset disabled={busy} className={styles.builder}>
      <div className={styles.treePanel}>
        <h3><FolderTree size={18} aria-hidden="true" />نقشه سایت</h3>
        <Tree pages={pages} selected={page} onSelect={(index) => { onSelect(index); setConfirmDelete(null); }} />
        <button type="button" className={styles.secondary} disabled={atLimit} onClick={() => addPage("")}>
          <Plus size={16} aria-hidden="true" />صفحه جدید
        </button>
        {page && pageBranch(pages, page).length < pageDepth && (
          <button type="button" className={styles.secondary} disabled={atLimit} onClick={() => addPage(page.id)}>
            <Plus size={16} aria-hidden="true" />افزودن زیرصفحه
          </button>
        )}
      </div>
      {page ? (
        <div className={styles.fields}>
          <div className={styles.blockHeader}>
            <h3>مشخصات صفحه</h3>
            <div className={styles.iconTools}>
              <MoveButtons noun="صفحه" first={position === 0} last={position === siblings.length - 1} move={movePage} />
            </div>
          </div>
          <div className={styles.pageSettings}>
            {Object.entries(sections.pages.fields).map(([key, config]) => {
              let field = config;
              if (key === "parent") field = { ...config, choices: parents };
              if (key === "menu") field = { ...config, choices: slots };
              return (
                <Field key={key} field={field} path={key} value={page[key]} invalid={key === invalidPath}
                  placeholder={key === "slug" ? slugFromTitle(page.title) || "ساخت خودکار از عنوان" : undefined}
                  onChange={changePage} />
              );
            })}
          </div>
          <div className={styles.path} dir="ltr">{pagePath(pages, page)}</div>
          <Blocks page={page} site={site} invalidPath={invalidPath} onChange={(value) => changePage("blocks", value)} />
          {hasChildren ? <p>برای حذف این صفحه ابتدا زیرصفحه‌هایش را جابه‌جا کنید.</p> : (
            <div className={styles.toolbar}>
              {confirmDelete === page.id ? (
                <>
                  <button type="button" className={styles.danger} onClick={() => {
                    onChange(pages.filter((entry) => entry !== page), 0);
                    setConfirmDelete(null);
                  }}>تأیید حذف صفحه</button>
                  <button type="button" className={styles.secondary} onClick={() => setConfirmDelete(null)}>انصراف</button>
                </>
              ) : <button type="button" className={styles.danger} onClick={() => setConfirmDelete(page.id)}><Trash2 size={16} />حذف صفحه</button>}
            </div>
          )}
        </div>
      ) : <p>با «صفحه جدید» اولین صفحه را به نقشه سایت اضافه کنید.</p>}
    </fieldset>
  );
}
