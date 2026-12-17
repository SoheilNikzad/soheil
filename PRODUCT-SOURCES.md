# Product publication sources

This site is a presentation layer. Product repositories listed in the manifest remain the canonical development sources.

- **review-sync:** verified static byte-for-byte mirror; daily and manual Actions runs compare against the captured baseline and prepare a review branch when source changes.
- **hold:** independent site edition, build output, or filename mismatch; reconcile manually before adding automatic synchronization.
- **private-hold:** source identity and credentials are omitted; no automatic access or publication.

Review branch changes before merging into main. The existing Pages deployment and calendar workflow are unchanged. A run never pushes to main, deletes site files, publishes private source material, or executes product source code. A site-side edit or unsafe new/deleted source file blocks that product until explicitly reconciled. Existing SOURCE_COMMIT markers are updated only with mirrored content changes.

Open the [product-source manifest](.github/product-sources.json) and [Actions workflow](.github/workflows/sync-products.yml) to see the current mapping and results.

## Source ownership
- `/accounting/` — [OmegaShell/OmegaPhi](https://github.com/OmegaShell/OmegaPhi) (hold pending Google API key review)
- `/metabank-demo/` — [MetaBankMoney/metabank-demo](https://github.com/MetaBankMoney/metabank-demo) (review-sync)
- `/explorer/` — [RaakhNet/explorer](https://github.com/RaakhNet/explorer) (review-sync)
- `/ffn/` — [RaakhNet/ffn](https://github.com/RaakhNet/ffn) (review-sync)
- `/ffn-hrm/` — [RaakhNet/ffn](https://github.com/RaakhNet/ffn) (hold)
- `/raakhnet/` — [RaakhNet/website](https://github.com/RaakhNet/website) (review-sync)
- `/scf/` — [RaakhNet/scf](https://github.com/RaakhNet/scf) (review-sync)
- `/cmx/` — [RJKit/RJ-CMX](https://github.com/RJKit/RJ-CMX) (review-sync)
- `/tiling/` — [RJKit/RJ-TIL](https://github.com/RJKit/RJ-TIL) (review-sync)
- `/time/` — [TheTokenomist/time](https://github.com/TheTokenomist/time) (review-sync)
- `/trading-lab/` — [MoneyLab-Finance/trading-lab](https://github.com/MoneyLab-Finance/trading-lab) (review-sync)
- `/hashlab/` — [MoneyLab-Finance/hashlab](https://github.com/MoneyLab-Finance/hashlab) (review-sync)
- `/seedkit/` — [MoneyLab-Finance/seedkit](https://github.com/MoneyLab-Finance/seedkit) (review-sync)
- `/p2pdex/` — [MoneyLab-Finance/p2pdex](https://github.com/MoneyLab-Finance/p2pdex) (review-sync)
- `/tokenshop/` — [MoneyLab-Finance/tokenshop](https://github.com/MoneyLab-Finance/tokenshop) (review-sync)
- `/nftshop/` — [MoneyLab-Finance/nftshop](https://github.com/MoneyLab-Finance/nftshop) (review-sync)
- `/moneylab/` — [MoneyLab-Finance/moneylab](https://github.com/MoneyLab-Finance/moneylab) (review-sync)
- `/steellet/` — [MoneyLab-Finance/steellet](https://github.com/MoneyLab-Finance/steellet) (hold)
- `/wesee/` — [MoneyLab-Finance/wesee](https://github.com/MoneyLab-Finance/wesee) (hold)
- `/wevm/` — [MoneyLab-Finance/wevm](https://github.com/MoneyLab-Finance/wevm) (hold)
- `/tokenfactory/` — private source; publication held (private-hold)
- `/cid/` — [CIDChat/cid](https://github.com/CIDChat/cid) (hold)
- `/cidui/` — [CIDChat/cid](https://github.com/CIDChat/cid) (hold)
- `/raakh/` — private source; publication held (private-hold)
