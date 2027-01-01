#!/bin/sh
# Rebuild the WebAssembly module the page loads. Run from the repository root.
# Needs blood 0.0.29 on PATH and wasm-ld (or BLOOD_WASM_LD set to its path).
# The module exports the @export functions in lib.blood, as listed in package.blood.
exec blood build --target wasm32-unknown-unknown --emit cdylib -o web/pendula.wasm
