# Slow `astro sync` with the Cloudflare adapter

Minimal reproducible example for [withastro/astro#16332](https://github.com/withastro/astro/issues/16332).

`astro sync` generates content/type declarations. With **`@astrojs/cloudflare`**
it takes **over a second**; with no adapter — or with the Node, Vercel, or
Netlify adapters — it finishes in **~30 ms**. The adapter adds ~1 s to type
generation, and that cost is paid again on every `astro build` and `astro check`.

The project is otherwise empty: one prerendered page, no content collections,
no integrations. The only thing that changes between the rows below is which
adapter is configured.

## Measured

`astro sync` (`[types] Generated` timing), median of 5 warm runs each, on this MRE:

| Adapter | `astro sync` (types generated) | vs. `none` |
| --- | --: | --: |
| none (no adapter) | 37 ms | 1× |
| `@astrojs/node` | 36 ms | 1× |
| `@astrojs/cloudflare` | **1.16 s** | **31×** |
| `@astrojs/vercel` | 38 ms | 1× |
| `@astrojs/netlify` | 29 ms | 1× |

Cloudflare is the only adapter that is not in the ~30 ms band.

## Reproduce

```sh
npm install
npm run bench          # runs `astro sync` against every adapter, prints the table above
```

Or measure a single adapter directly — the adapter is selected by the `ADAPTER`
env var (`none` | `node` | `cloudflare` | `vercel` | `netlify`):

```sh
ADAPTER=cloudflare npm run sync   # -> [types] Generated ~1.2s
ADAPTER=none       npm run sync   # -> [types] Generated ~30ms
```

`bench.mjs` does one discarded warm-up per adapter (Vite re-optimizes its
dependency cache when the resolved config changes), then reports the median of
the steady-state `[types] Generated` times.

## Expected vs. actual

- **Expected:** `astro sync` generates type declarations quickly regardless of
  the configured adapter, as Node, Vercel, and Netlify do.
- **Actual:** `@astrojs/cloudflare` makes type generation ~31× slower (~30 ms → ~1.16 s).

## Environment

```text
Astro                    v6.4.3
Node                     v24.16.0
System                   macOS (x64)
Output                   static
Integrations             none

@astrojs/cloudflare      v13.6.1
@astrojs/node            v10.1.3
@astrojs/vercel          v10.0.8
@astrojs/netlify         v7.0.12
```
