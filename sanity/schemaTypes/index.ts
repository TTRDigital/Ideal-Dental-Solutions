import { itemTypes, nodeTypes, richText, wpImage } from "./content";
import { contentSection, pageAddition } from "./pageAddition";
import { archivePage, elementorTemplate, formSetting, notFoundPage, page, photoSwaps, searchPage, seo, siteHeader, siteSettings } from "./documents";

export const schemaTypes = [
  siteSettings,
  page,
  archivePage,
  notFoundPage,
  searchPage,
  siteHeader,
  elementorTemplate,
  seo,
  formSetting,
  pageAddition,
  photoSwaps,
  contentSection,
  wpImage,
  richText,
  ...nodeTypes,
  ...itemTypes,
];

/** Documents that exist once and cannot be created, duplicated or deleted. */
export const singletonTypes = new Set(["siteSettings", "notFoundPage", "siteHeader", "searchPage"]);
