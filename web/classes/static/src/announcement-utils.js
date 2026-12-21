/**
 * @fileoverview Utilities for announcements and updates in.
 * @version      1.0.0
 * @package      CrimsonScheduler
 * @author       NinjaO9
 */

/**
 * Verifies that the provided value is a record (object)
 * @param {*} value 
 * @returns {boolean}
 */
export function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

/** 
 * Returns the configuration URL for the current environment.
 */
export function configUrl(local_url, remote_url, hostname = window.location.hostname) {
  return ["localhost", "127.0.0.1", "::1", "[::1]"].includes(hostname)
    ? local_url
    : remote_url;
}

/**
 * Checks if the provided value is a date
 * @param {*} value 
 * @returns {boolean}
 */
export function isDate(value) {
  return typeof value === "string" && value.trim() !== "" && Number.isFinite(Date.parse(value));
}

/**
 * Validates links within announcement to be only http or https.
 */
export function safeHttpUrl(value) {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value, window.location.origin);
    return url.protocol === "https:" || url.protocol === "http:" ? url.href : null;
  } catch {
    return null;
  }
}