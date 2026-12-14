import { EYWARIA_TPL_MFIP_ERROR_CODE, EywariaTplMfipFailure } from '@eywaria-tpl-mfip/core';

/**
 * Runs a settings write a face asked for, and turns the layer's refusal - a layer this runtime has
 * no file for, a value its schema refuses - into the station's, in the layer's own words: the
 * sentence is written for the person, and a plain `Error` would reach the face as "RPC request
 * failed". Every write a face makes goes through here.
 */
export function refusedAsSetting<T>(write: () => T): T {
  try {
    return write();
  } catch (error) {
    throw new EywariaTplMfipFailure(
      EYWARIA_TPL_MFIP_ERROR_CODE.SETTING_REFUSED,
      error instanceof Error ? error.message : String(error),
      { cause: error },
    );
  }
}
