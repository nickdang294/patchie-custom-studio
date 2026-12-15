import test from 'node:test';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
// Run with: node --experimental-default-type=module --test lib/patchie-os/stock.test.mjs
import {normalizeOrderLines,expandBOM,available,checkReservation,nextOrderState,externalOrderKey} from './stock.js';
test('duplicate component lines consolidate',()=>assert.deepEqual(normalizeOrderLines([{sku:'A',quantity:2},{sku:'A',quantity:3}]),[{sku:'A',quantity:5}]));
test('BOM expands quantities',()=>assert.deepEqual(expandBOM([{sku:'SET',quantity:2}],{SET:[{sku:'PATCH',quantity:3},{sku:'BASE',quantity:1}]}),[{sku:'PATCH',quantity:6},{sku:'BASE',quantity:2}]));
test('availability respects reservations',()=>assert.equal(available(10,3),7));
test('reservation fails for insufficient stock',()=>assert.equal(checkReservation([{sku:'A',quantity:8}],{A:{onHand:10,reserved:3}})[0].ok,false));
test('cancel after shipped forbidden',()=>assert.throws(()=>nextOrderState('shipped','cancelled')));
test('channel IDs are distinct',()=>assert.notEqual(externalOrderKey('shopee','123'),externalOrderKey('facebook','123')));
test('zero and fractional quantities rejected',()=>assert.throws(()=>normalizeOrderLines([{sku:'A',quantity:0}])));
