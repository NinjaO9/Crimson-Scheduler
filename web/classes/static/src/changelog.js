/**
 * @fileoverview Loads and displays the remotely configured global changelog.
 * @version      1.0.0
 * @package      CrimsonScheduler
 * @author       NinjaO9
 */

import {isRecord, configUrl, isDate, safeHttpUrl} from "./announcement-utils.js"

const REMOTE_CONFIG_URL = "https://ninjao9.github.io/Crimson-Scheduler/api/v1/announcements/changelog.json";
const LOCAL_CONFIG_URL = "/static/notifications/changelog.local.json";
const REQUEST_TIMEOUT_MS = 2000;
const STORAGE_KEY_PREFIX = "crimson-changelog:";
const MIN_TEXT_SIZE_PX = 12;
const TEXT_SIZE_STEP_PX = 0.25;
const MAX_TEXT_LINES = 3;

/**
 * Creates an element with optional class and text content.
 */
function createElementWithText(tagName, className, text) {
    const element = document.createElement(tagName);
    if (className) element.className = className;
    element.textContent = text === null || text === undefined ? "" : String(text);
    return element;
}

/** 
 * Creates and appends a text element to a parent.
 */
function appendTextElement(parent, tagName, className, text) {
    const element = createElementWithText(tagName, className, text);
    parent.appendChild(element);
    return element;
}

/** 
 * @typedef {{
 *      schemaVersion: number,
 *      id: string,
 *      date: string,
 *      title: string,
 *      description: string,
 *      features: Feature[]
 *      }} Changelog
 */

/** 
 * @typedef {{
 *           title: string,
 *           description: string
 *      }} Feature
 */

/**
 * Renders the changelog to present to the user
 */
export async function renderChangelog() {
    const changeLog = await fetchChangelog();
    if (!changeLog || hasSeenChangelog(changeLog)) return;
    const changeLogModal = document.getElementById("whatsNewModal");
    changeLogModal.addEventListener("hidden.bs.modal", () => persistChangelogSeen(changeLog));

    const changeLogTitle = changeLogModal.querySelector("#whatsNewTitle");
    const changeLogDescriptiopn = changeLogModal.querySelector("#whatsNewDescription");
    const changeLogDate = changeLogModal.querySelector("#whatsNewDate");
    const modalBody = changeLogModal.querySelector(".modal-body");
    

    changeLogTitle.textContent = changeLog.title;
    changeLogDate.textContent = changeLog.date;
    // Funky lil styling I wanted to add
    const match = /\bCougs?\b/i.exec(changeLog.description);
    if (match) {
        const cougs = document.createElement("span");
        cougs.className = "whats-new-cougs";
        cougs.textContent = match[0];

        changeLogDescriptiopn.replaceChildren(document.createTextNode(changeLog.description.slice(0, match.index)), cougs, changeLog.description.slice(match.index + match[0].length));
    }
    else {
        changeLogDescriptiopn.textContent = changeLog.description;
    }
    modalBody.append(formatFeatures(changeLog.features));

    const previousFocus = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : document.querySelector(".navbar-brand");
    changeLogModal.addEventListener("hide.bs.modal", () => { if (changeLogModal.contains(document.activeElement)) previousFocus?.focus(); });

    const modal = new bootstrap.Modal(changeLogModal);
    modal.show();    
}

/**
 * Takes features saved in the JSON and formats them in HTML.
 * @param {Feature[]} features - Features to format
 */
function formatFeatures(features) {
    const featureContainer = document.createElement("dl");
    featureContainer.id = "featureContainer";
    for (const {title, description} of features)
    {
        const newFeature = createElementWithText("dt", "feature-title", title);
        appendTextElement(newFeature, "dd", "feature-desc text-muted", description);
        featureContainer.append(newFeature);
    }
    return featureContainer;
}

/**
 * Sets a cookie of having seen the changelog.
 * @param {Changelog} changelog - Changelog JSON
 */
function persistChangelogSeen(changelog) {
    if (localStorage.getItem(`${STORAGE_KEY_PREFIX}${changelog.id}`) === "true") return;
    localStorage.setItem(`${STORAGE_KEY_PREFIX}${changelog.id}`, "true");
}

/**
 * Checks if the changelog has been seen by the user.
 * @param {Changelog} changelog - Changelog JSON
 */
function hasSeenChangelog(changelog) {
    return (localStorage.getItem(`${STORAGE_KEY_PREFIX}${changelog.id}`) === "true");
}

/**
 * Validates untrusted changelog JSON and returns a normalized record.
 * @param {Object} Changelog - JSON from crimson-data 
 * @returns {Changelog} Structured Changelog object
 */
function parseChangelog(value) {
    if (!isRecord(value) || value.schemaVersion !== 1 ||
      typeof value.id !== "string" || !value.id.trim() ||
      typeof value.title !== "string" || !value.title.trim() ||
      typeof value.date !== "string" || !value.date.trim() ||
      typeof value.description !== "string" || !value.description.trim()) return null;

    let pFeatures = [];
    if (!Array.isArray(value.features)) return null;
    
    try {
        for ( const {title, description} of value.features) {
            if (typeof title !== "string" || typeof description !== "string") return null;
            pFeatures.push({title, description});
        }
    }
    catch {
        return null;
    }

    return {
        schemaVersion: 1,
        id: value.id.trim(),
        date: value.date,
        title: value.title.trim(),
        description: value.description.trim(),
        features : pFeatures,
        
    };
}

/** 
 * Loads and validates announcement JSON without allowing a network error to escape.
 */
async function fetchChangelog(
  fetchImpl = window.fetch.bind(window),
  cUrl = configUrl(LOCAL_CONFIG_URL, REMOTE_CONFIG_URL),
) {
  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    const response = await fetchImpl(cUrl, { cache: "no-cache", signal: controller.signal });
    if (!response.ok) return null;
    return parseChangelog(await response.json());
  } catch {
    return null;
  } finally {
    window.clearTimeout(timeoutId);
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => { void renderChangelog(); }, { once: true });
} else {
  void renderChangelog();
}
