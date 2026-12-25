// Review calibration from the 19 active base variants, 2026-12-25.
// Coordinates are conservative normalized rectangles on the exact square catalogue photos,
// not a claim of physically measured adhesive area. Unknown/replaced photos fail closed.
// All 38 source faces were reviewed. Body edges, hardware and card windows are excluded.
export const COLOR_FIT_ZONES = {
  "phu-kien::bag. tag": {
    "front": {
      "outer": [
        0.418,
        0.365,
        0.582,
        0.933
      ]
    },
    "back": {
      "outer": [
        0.418,
        0.475,
        0.582,
        0.933
      ]
    }
  },
  "bag::cosmetic pouch": {
    "front": {
      "outer": [
        0.18,
        0.18,
        0.82,
        0.82
      ]
    },
    "back": {
      "outer": [
        0.18,
        0.18,
        0.82,
        0.82
      ]
    }
  },
  "passport-holder::passport holder": {
    "front": {
      "outer": [
        0.25,
        0.13,
        0.75,
        0.88
      ]
    },
    "back": {
      "outer": [
        0.25,
        0.13,
        0.75,
        0.88
      ]
    }
  },
  "phu-kien::id card holder": {
    "front": {
      "outer": [
        0.235,
        0.145,
        0.765,
        0.927
      ],
      "excluded": [
        [
          0.342,
          0.245,
          0.658,
          0.825
        ]
      ]
    },
    "back": {
      "outer": [
        0.24,
        0.145,
        0.76,
        0.923
      ]
    }
  },
  "phu-kien::idol card holder": {
    "front": {
      "outer": [
        0.295,
        0.32,
        0.705,
        0.875
      ],
      "excluded": [
        [
          0.34,
          0.398,
          0.66,
          0.755
        ]
      ]
    },
    "back": {
      "outer": [
        0.295,
        0.32,
        0.705,
        0.875
      ]
    }
  }
};
export const REVIEWED_COLOR_FACES = {
  "base-231caa6a1ee349d289520e7946eff1d1": {
    "base_key": "phu-kien::bag. tag",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Bag%20Tag/Striped_Rib_Knit_Pouch_Turquoise_Loop.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Bag%20Tag/Restored_Striped_Knit_Band_Removed.webp"
    }
  },
  "base-6ae3a9c7e25645348421a9b609a1231a": {
    "base_key": "phu-kien::bag. tag",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Bag%20Tag/brown_back.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Bag%20Tag/brown_front.webp"
    }
  },
  "base-e74c0f4a788d41a1879b81731a67c4e2": {
    "base_key": "phu-kien::bag. tag",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Bag%20Tag/yellow_back.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Bag%20Tag/yellow_front.webp"
    }
  },
  "base-eed3df0fbdb846918ff1645bd07b0f49": {
    "base_key": "phu-kien::bag. tag",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Bag%20Tag/blue_back.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Bag%20Tag/blue_front.webp"
    }
  },
  "base-b0ce8237d5944d8f9a640a66c5b83b4d": {
    "base_key": "phu-kien::bag. tag",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Bag%20Tag/teal_back.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Bag%20Tag/teal_front.webp"
    }
  },
  "base-21b49ec88f8e4119ac7089a108d9b1f8": {
    "base_key": "bag::cosmetic pouch",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/040b2bbf-17d5-4b3c-bde4-adee88c3e752.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/7c8ca319-6676-4990-b99d-692dc1cb8021.webp"
    }
  },
  "base-0addc81aa8bf4a288bd741cac6090779": {
    "base_key": "bag::cosmetic pouch",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/b3713fc6-d913-412a-b3d8-77149565e985.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/7f0ccf97-be87-448e-9015-f0adf58f5371.webp"
    }
  },
  "base-9f00e76fef444e9b981da803e4885c57": {
    "base_key": "bag::cosmetic pouch",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/6afa00a1-ca00-4e5a-98f8-c7bb0e6a785f.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/79891f4b-1e88-4f4f-9008-a939c2a68b95.webp"
    }
  },
  "base-938c3c36a1f54855b3948a14fbda316b": {
    "base_key": "phu-kien::id card holder",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/ID%20Card%20Holder/Card_Holder_Beige_Back_Vertical.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/ID%20Card%20Holder/Card_Holder_Beige_Front_Vertical.webp"
    }
  },
  "base-d47ad05c1f7e4b2487683fa6b54073a8": {
    "base_key": "phu-kien::id card holder",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/ID%20Card%20Holder/Card_Holder_Pink_Back.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/ID%20Card%20Holder/Card_Holder_Pink_Front.webp"
    }
  },
  "base-c2217fb12fef480bab4d08475213e6df": {
    "base_key": "phu-kien::id card holder",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/ID%20Card%20Holder/Card_Holder_Yellow_Back.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/ID%20Card%20Holder/Card_Holder_Yellow_Front.webp"
    }
  },
  "base-ff76c0e3690146308de42cd381457eab": {
    "base_key": "phu-kien::id card holder",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/ID%20Card%20Holder/Card_Holder_Blue_Back.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/ID%20Card%20Holder/Card_Holder_Blue_Front.webp"
    }
  },
  "base-627efd776aa3474cb9f35e7f1b37cd08": {
    "base_key": "phu-kien::idol card holder",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Idol%20Card%20Holder/black_back.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Idol%20Card%20Holder/black_front.webp"
    }
  },
  "base-0f1c30ed7d6f4032a36d523c11d1b54a": {
    "base_key": "phu-kien::idol card holder",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Idol%20Card%20Holder/blue_back.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Idol%20Card%20Holder/blue_front.webp"
    }
  },
  "base-91d5b6e577e34dfca9afbd8bf99918f3": {
    "base_key": "phu-kien::idol card holder",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Idol%20Card%20Holder/navy_back.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Idol%20Card%20Holder/navy_front.webp"
    }
  },
  "base-2e56d528cc9248df9509491275c86ca4": {
    "base_key": "phu-kien::idol card holder",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Idol%20Card%20Holder/pink_back.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/Base%20Product/Idol%20Card%20Holder/pink_front.webp"
    }
  },
  "base-cc5ce065181e43cb8df2950082da1d06": {
    "base_key": "passport-holder::passport holder",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/e4d2e359-68d7-46c9-824f-43c71978e43d.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/6057eb22-8115-41d0-975b-5798d0dd4cf0.webp"
    }
  },
  "base-6830f5ad58d14533891e6763fbb0fe6a": {
    "base_key": "passport-holder::passport holder",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/04c34c70-604f-400f-8c56-c43181bce9dd.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/382bf203-85d7-4399-81ad-a68425a3cb81.webp"
    }
  },
  "base-ccf27fbf1474410fa1ec40ba361cee97": {
    "base_key": "passport-holder::passport holder",
    "views": {
      "back": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/be749b08-4c49-4f22-ae88-8dc819c22662.webp",
      "front": "https://hbbsdopyewzykfxcoejl.supabase.co/storage/v1/object/public/patch-assets/0d307659-df7f-45fd-9163-ef15abebfa22.webp"
    }
  }
};

const finitePositive = value => Number.isFinite(Number(value)) && Number(value) > 0;
const scaleKeys = ['reference_width_cm','reference_height_cm','image_fit_percent','image_fit_height_percent'];
export function previewViewImage(product, view) {
  return product?.view_images?.[view] || (view === 'front' ? product?.image_url : null);
}
export function compatibleColorModels(source, target) {
  if (!source || !target || source.id === target.id || !source.base_key || source.base_key !== target.base_key || source.product_type !== target.product_type) return false;
  return scaleKeys.every(k => finitePositive(source[k]) && finitePositive(target[k]) && Number(source[k]) === Number(target[k]));
}
export function patchFitsBase(patch, base) {
  if (!patch || !base) return false;
  const fit=(value,min,max)=> {
    const v=Number(value), lo=Number(min)||0, hi=Number(max)||0;
    return Number.isFinite(v) && v>0 && (!lo||v>=lo) && (!hi||v<=hi);
  };
  return fit(patch.width_cm,base.min_patch_width_cm,base.max_patch_width_cm) && fit(patch.height_cm,base.min_patch_height_cm,base.max_patch_height_cm);
}
export function patchDisplaySize(patch, base) {
  if (!patch || !base || !scaleKeys.every(k=>finitePositive(base[k])) || !finitePositive(patch.width_cm) || !finitePositive(patch.height_cm)) return null;
  if (Number(base.image_fit_percent)>100 || Number(base.image_fit_height_percent)>100) return null;
  const clamp = n=>Math.max(0.001,Math.min(1,n));
  return {width:clamp(Number(patch.width_cm)/Number(base.reference_width_cm)*Number(base.image_fit_percent)/100),
    height:clamp(Number(patch.height_cm)/Number(base.reference_height_cm)*Number(base.image_fit_height_percent)/100)};
}
// The approved pink pilot uses the edge band; individual photos differ by a few pixels.
const CARD_FRONT_ZONES = {
  'base-938c3c36a1f54855b3948a14fbda316b': {outer:[.236,.138,.764,.929],excluded:[[.345,.254,.655,.8217]]},
  'base-d47ad05c1f7e4b2487683fa6b54073a8': {outer:[140/600,79/600,460/600,562/600],excluded:[[207/600,151/600,393/600,493/600]]},
  'base-c2217fb12fef480bab4d08475213e6df': {outer:[.234,.13,.767,.937],excluded:[[.345,.2517,.655,.8217]]},
  'base-ff76c0e3690146308de42cd381457eab': {outer:[.234,.132,.766,.934],excluded:[[.345,.2517,.655,.8217]]}
};
function fitZone(product, view) {
  const reviewed=REVIEWED_COLOR_FACES[product.id];
  if (!reviewed || reviewed.base_key!==product.base_key || !reviewed.views[view] || reviewed.views[view]!==previewViewImage(product,view)) return null;
  return (view==='front' && CARD_FRONT_ZONES[product.id]) || COLOR_FIT_ZONES[product.base_key]?.[view] || null;
}
function bounds(item, patch, product) {
  const s=patchDisplaySize(patch,product);
  if(!s || item.x==null || item.y==null || !Number.isFinite(Number(item.x)) || !Number.isFinite(Number(item.y)) || !Number.isFinite(Number(item.rotation||0)))return null;
  const x=Number(item.x),y=Number(item.y),r=Number(item.rotation||0)*Math.PI/180;
  const w=Math.abs(s.width*Math.cos(r))+Math.abs(s.height*Math.sin(r));
  const h=Math.abs(s.width*Math.sin(r))+Math.abs(s.height*Math.cos(r));
  return [x-w/2,y-h/2,x+w/2,y+h/2];
}
const overlaps=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const inside=(a,b)=>a[0]>=b[0]&&a[1]>=b[1]&&a[2]<=b[2]&&a[3]<=b[3];
export function colorLayoutFits(placements, patchMap, source, target) {
  if(!compatibleColorModels(source,target) || !Array.isArray(placements) || !placements.length || placements.length>12) return false;
  const seenByView=new Map();
  for(const item of placements){
    const patch=patchMap.get(String(item.patch_id)), view=item.view || 'front';
    const zone=fitZone(target,view), sourceZone=fitZone(source,view);
    if(!zone||!sourceZone||!patchFitsBase(patch,source)||!patchFitsBase(patch,target))return false;
    const box=bounds(item,patch,target), sourceBox=bounds(item,patch,source);
    if(!box||!sourceBox||!inside(box,zone.outer)||!inside(sourceBox,sourceZone.outer)||
      (zone.excluded||[]).some(ex=>overlaps(box,ex))||(sourceZone.excluded||[]).some(ex=>overlaps(sourceBox,ex)))return false;
    const previous=seenByView.get(view)||[];
    if(previous.some(old=>overlaps(old,box)))return false;
    seenByView.set(view,[...previous,box]);
  }
  return true;
}
export function makeColorPreview(placements, patchMap, target) {
  const view=placements.some(p=>(p.view||'front')==='front')?'front':placements[0]?.view||'front';
  const base_image_url=previewViewImage(target,view);
  if(!base_image_url)return null;
  const items=[];
  for(const item of placements.filter(p=>(p.view||'front')===view)){
    const patch=patchMap.get(String(item.patch_id)), s=patchDisplaySize(patch,target);
    if(!s||!patch?.image_url)return null;
    items.push({patch_id:String(item.patch_id),image_url:patch.image_url,x:Number(item.x),y:Number(item.y),rotation:Number(item.rotation||0),width:s.width,height:s.height});
  }
  return {view,base_image_url,items};
}
