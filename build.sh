#!/bin/sh
# Rebuild the WebAssembly module the page loads.
exec blood build --target wasm32-unknown-unknown --emit cdylib -o web/pendula.wasm
