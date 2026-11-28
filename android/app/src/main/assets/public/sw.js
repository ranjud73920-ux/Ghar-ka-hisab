/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-8d0d8005'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "ca7edc562ab600014d7974e25b40e1b3"
  }, {
    "url": "pwa-512x512.png",
    "revision": "5b5c97a6fd76e55ea64d76a7938939c2"
  }, {
    "url": "pwa-192x192.png",
    "revision": "a58ab8efbdc2b12c0aa48254e9e90069"
  }, {
    "url": "manifest.webmanifest",
    "revision": "f645f0804b3a32a095c2c01b458b1a31"
  }, {
    "url": "index.html",
    "revision": "442f9c06c7c88e16cad94b7e00f98691"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "c801db722abd9d7b3e88cb6e6f4f5cb2"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/purify.es-Ddo9-xRH.js",
    "revision": null
  }, {
    "url": "assets/jspdf.es.min-CBJCl0ra.js",
    "revision": null
  }, {
    "url": "assets/index.es-BbAzgGip.js",
    "revision": null
  }, {
    "url": "assets/index-CnN1su51.js",
    "revision": null
  }, {
    "url": "assets/index-BMROZTXX.css",
    "revision": null
  }, {
    "url": "assets/html2canvas-CpFGiZa5.js",
    "revision": null
  }, {
    "url": "pwa-192x192.png",
    "revision": "a58ab8efbdc2b12c0aa48254e9e90069"
  }, {
    "url": "pwa-512x512.png",
    "revision": "5b5c97a6fd76e55ea64d76a7938939c2"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "ca7edc562ab600014d7974e25b40e1b3"
  }, {
    "url": "manifest.webmanifest",
    "revision": "f645f0804b3a32a095c2c01b458b1a31"
  }], {
    "ignoreURLParametersMatching": [/.*/]
  });
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("/index.html"), {
    denylist: [/^\/api\//]
  }));
  workbox.registerRoute(({
    sameOrigin,
    url
  }) => sameOrigin && !url.pathname.startsWith("/api/") && !url.pathname.startsWith("/@") && !url.pathname.startsWith("/assets/aistudio/"), new workbox.NetworkFirst({
    "cacheName": "ghar-ka-hisab-app-v3",
    "networkTimeoutSeconds": 4,
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 120,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 20,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
