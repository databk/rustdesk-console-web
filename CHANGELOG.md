# [1.10.0](https://github.com/databk/rustdesk-console-web/compare/1.9.0...1.10.0) (2026-12-20)


### Bug Fixes

* hide debug OpenAPI and SettingDrawer in production ([#472](https://github.com/databk/rustdesk-console-web/issues/472)) ([a683af9](https://github.com/databk/rustdesk-console-web/commit/a683af95e10aa15889673a7979b0f5d283d94372))


### Features

* **custom-client:** add Configuration Name input field ([#470](https://github.com/databk/rustdesk-console-web/issues/470)) ([e2d1efb](https://github.com/databk/rustdesk-console-web/commit/e2d1efb5d551eec1e51dda4edf71d328099c2641))
* **devices:** add deleted-device list and restore UI ([#590](https://github.com/databk/rustdesk-console-web/issues/590)) ([#467](https://github.com/databk/rustdesk-console-web/issues/467)) ([9c7003d](https://github.com/databk/rustdesk-console-web/commit/9c7003d74e11f1cec0e80c28e45f3ff0c5bf1e3c))
* **login:** add enforce_tfa_setup step for forced 2FA configuration ([#471](https://github.com/databk/rustdesk-console-web/issues/471)) ([94baa2d](https://github.com/databk/rustdesk-console-web/commit/94baa2dbfe6dde1c3a6ec801d770a5487fb5fb41))
* **setup:** add first-run administrator setup page ([#468](https://github.com/databk/rustdesk-console-web/issues/468)) ([aaf2d0a](https://github.com/databk/rustdesk-console-web/commit/aaf2d0ab917d4ce9a31942cbc81b893acfbf20d6))



# [1.9.0](https://github.com/databk/rustdesk-console-web/compare/1.8.1...1.9.0) (2026-12-09)


### Bug Fixes

* **i18n:** fix misaligned tooltips and unify site-wide locale copy ([#464](https://github.com/databk/rustdesk-console-web/issues/464)) ([bddf25f](https://github.com/databk/rustdesk-console-web/commit/bddf25fc976596d59c505be30c7127ad1193e21f))
* **login:** let users choose and order 2FA methods ([#450](https://github.com/databk/rustdesk-console-web/issues/450)) ([cf62c4e](https://github.com/databk/rustdesk-console-web/commit/cf62c4e20e0c94a1d320077a1593c978fbf8dc19)), closes [#573](https://github.com/databk/rustdesk-console-web/issues/573)


### Features

* **servers:** add server config export with QR code ([#457](https://github.com/databk/rustdesk-console-web/issues/457)) ([1097dce](https://github.com/databk/rustdesk-console-web/commit/1097dcef3ae155665077508ec643e57bd75b9d43)), closes [#576](https://github.com/databk/rustdesk-console-web/issues/576)
* **web-client:** add core remote session controls, macros, screenshot, and dock hook ([#461](https://github.com/databk/rustdesk-console-web/issues/461)) ([92ff55b](https://github.com/databk/rustdesk-console-web/commit/92ff55b36a6d83290e2bd6221a01b6462c9c0664))
* **web-client:** add in-session floating camera preview dialog ([#466](https://github.com/databk/rustdesk-console-web/issues/466)) ([97e3921](https://github.com/databk/rustdesk-console-web/commit/97e3921a06872d14eddd2266ca72e9c9e1d232b8))
* **web-client:** add RDP reconnect, Windows session picker, and shortcut UX ([#465](https://github.com/databk/rustdesk-console-web/issues/465)) ([86dba7d](https://github.com/databk/rustdesk-console-web/commit/86dba7d1917d7d40673bd066948f58cfe7af619c))
* **web-client:** add visual topology settings page and gateway probe UI ([#451](https://github.com/databk/rustdesk-console-web/issues/451)) ([883c4e5](https://github.com/databk/rustdesk-console-web/commit/883c4e59a09eccd2f1252dbaa01484b7d613d57a))
* **web-client:** add web_client.view_camera permission gating and camera mode UI ([#463](https://github.com/databk/rustdesk-console-web/issues/463)) ([eb9d825](https://github.com/databk/rustdesk-console-web/commit/eb9d8251e19c2c822d5e914015c0f8d83f9c13f2))
* **web-client:** add WebRTC P2P transport, worker bridge, and settings UI ([#455](https://github.com/databk/rustdesk-console-web/issues/455)) ([0cf8337](https://github.com/databk/rustdesk-console-web/commit/0cf83373b0f45dbe365806892e047604ec448f9a))
* **web-client:** modularize remote session workspace UI and multi-tab controls ([#462](https://github.com/databk/rustdesk-console-web/issues/462)) ([a5bc221](https://github.com/databk/rustdesk-console-web/commit/a5bc2217a358539b25cf06bb9c21a2d642ee6b92)), closes [#461](https://github.com/databk/rustdesk-console-web/issues/461)
* **web-client:** redesign lobby command bar, device filters, and recent/favorite picker ([#458](https://github.com/databk/rustdesk-console-web/issues/458)) ([d27b50a](https://github.com/databk/rustdesk-console-web/commit/d27b50a2b0c7d867fb25652c14089b04020e429c))
* **web-client:** upgrade quality monitor HUD sparklines and Windows 11 file explorer ([#459](https://github.com/databk/rustdesk-console-web/issues/459)) ([0d30999](https://github.com/databk/rustdesk-console-web/commit/0d30999255065d839c9b93fe5c53c68214203b92))



## [1.8.1](https://github.com/databk/rustdesk-console-web/compare/1.8.0...1.8.1) (2026-12-04)


### Bug Fixes

* **devices:** encode device UUID in API paths ([#433](https://github.com/databk/rustdesk-console-web/issues/433)) ([f3d3a11](https://github.com/databk/rustdesk-console-web/commit/f3d3a11864d95a8cc73cb764dbfd1eccc0a00dfa)), closes [#534](https://github.com/databk/rustdesk-console-web/issues/534)
* **server:** support WebSocket upgrades, streaming uploads, and proxy headers in native server ([#441](https://github.com/databk/rustdesk-console-web/issues/441)) ([6156fc4](https://github.com/databk/rustdesk-console-web/commit/6156fc44e46891ff26e562a6dd32009a4c5e59f8))
* **updater:** replace Done+Close with Refresh page and hide stale succeeded banner ([#443](https://github.com/databk/rustdesk-console-web/issues/443)) ([09303e0](https://github.com/databk/rustdesk-console-web/commit/09303e09ec49e407fb4b2830749312e003e4b86a))
* **updater:** suppress transient polling error toasts during update restarts ([#440](https://github.com/databk/rustdesk-console-web/issues/440)) ([8f64d50](https://github.com/databk/rustdesk-console-web/commit/8f64d506cfbc7956d3c3caf0feb4a6a54b329055))
* **web-client:** support TOTP two-factor authentication ([#572](https://github.com/databk/rustdesk-console-web/issues/572)) ([#445](https://github.com/databk/rustdesk-console-web/issues/445)) ([37df323](https://github.com/databk/rustdesk-console-web/commit/37df323105c046ed2384a5c52b240144d80c2b12))



# [1.8.0](https://github.com/databk/rustdesk-console-web/compare/1.7.0...1.8.0) (2026-11-22)


### Bug Fixes

* add --provenance=false to imagetools create for ACR ([#413](https://github.com/databk/rustdesk-console-web/issues/413)) ([c2c3fe4](https://github.com/databk/rustdesk-console-web/commit/c2c3fe43f0ff82ca2839209ad342a1af14183d4e))
* **custom-client:** remove redundant cancel button from build modal footer ([#416](https://github.com/databk/rustdesk-console-web/issues/416)) ([43bd7bd](https://github.com/databk/rustdesk-console-web/commit/43bd7bdaaf2d3921e815303badc135c7431c8863))
* disable provenance for ACR compatibility ([#412](https://github.com/databk/rustdesk-console-web/issues/412)) ([75eb65d](https://github.com/databk/rustdesk-console-web/commit/75eb65da072de0c40f9f8d3f95f12c890daf38ed))
* **i18n:** migrate nexus translation keys to customClient namespace ([#417](https://github.com/databk/rustdesk-console-web/issues/417)) ([76e2539](https://github.com/databk/rustdesk-console-web/commit/76e2539ebd642465cfbaaf8e931b679cd22352fe))
* **nginx:** auto-detect DNS resolver from /etc/resolv.conf ([#405](https://github.com/databk/rustdesk-console-web/issues/405)) ([dba37ae](https://github.com/databk/rustdesk-console-web/commit/dba37aec6c3fb7dcd9ac43583a0d231ac0e8ed7c))
* **nginx:** set client_max_body_size to 200m for large file uploads ([#421](https://github.com/databk/rustdesk-console-web/issues/421)) ([115fcdf](https://github.com/databk/rustdesk-console-web/commit/115fcdf07b0c57be75a9335bde5ea7f2fbe4ec3c))
* **nginx:** use ^~ for /api/ location to prevent regex override ([#420](https://github.com/databk/rustdesk-console-web/issues/420)) ([a4ebe24](https://github.com/databk/rustdesk-console-web/commit/a4ebe246a44ab9e711580d5c6f49fc367b562d58))
* replace imagetools with second build for ACR push ([#414](https://github.com/databk/rustdesk-console-web/issues/414)) ([06db5e5](https://github.com/databk/rustdesk-console-web/commit/06db5e5291115d180cf7f71ab7fe8e19e0db8c8c))
* **servers:** scope management actions to service instances ([#377](https://github.com/databk/rustdesk-console-web/issues/377)) ([aa20219](https://github.com/databk/rustdesk-console-web/commit/aa20219af0a0c4cb5c9203e254ca4c866c72db86))
* **strategy:** align config option keys with RustDesk client ([#399](https://github.com/databk/rustdesk-console-web/issues/399)) ([850fc81](https://github.com/databk/rustdesk-console-web/commit/850fc811fb2aab6bd87e6f71d272a1563e294c4c))
* use generator repo for GitHub Actions link in build list ([#427](https://github.com/databk/rustdesk-console-web/issues/427)) ([5f797e9](https://github.com/databk/rustdesk-console-web/commit/5f797e940a72e8c55b8b2f482ba57549f5a83f4c))
* use incremental data updates instead of full table reload during polling ([#426](https://github.com/databk/rustdesk-console-web/issues/426)) ([2ccf468](https://github.com/databk/rustdesk-console-web/commit/2ccf468abef0218e1c15cce21fb6773eebd02fcd))
* **web-client:** allow non-Windows peer platforms to connect ([#389](https://github.com/databk/rustdesk-console-web/issues/389)) ([af1f033](https://github.com/databk/rustdesk-console-web/commit/af1f0337cf3731aafbec11fe3ebc36cfa82b6891))


### Features

* add ACR Docker image push to CI workflows ([#411](https://github.com/databk/rustdesk-console-web/issues/411)) ([a236f90](https://github.com/databk/rustdesk-console-web/commit/a236f90bda383083e87f216f45134958fc6d5efc))
* **address-book:** connect to devices in browser from address book ([#383](https://github.com/databk/rustdesk-console-web/issues/383)) ([f500de6](https://github.com/databk/rustdesk-console-web/commit/f500de6d696d5863d92749b18ed3e05e9c8489d3))
* **audits:** show client IP and user agent of console audit records ([#425](https://github.com/databk/rustdesk-console-web/issues/425)) ([fa72b3f](https://github.com/databk/rustdesk-console-web/commit/fa72b3f1a2be599d13035c89c1244edaa364351b)), closes [databk/rustdesk-console#528](https://github.com/databk/rustdesk-console/issues/528)
* **custom-client:** add multi-step build flow with strategy config ([#415](https://github.com/databk/rustdesk-console-web/issues/415)) ([949c1be](https://github.com/databk/rustdesk-console-web/commit/949c1be4e04489f79639645a266cdee952d03219))
* **custom-client:** align build status with GitHub Actions conclusion ([#423](https://github.com/databk/rustdesk-console-web/issues/423)) ([423b392](https://github.com/databk/rustdesk-console-web/commit/423b392b3ede21754b65a2cfc2a78a4238cac252))
* **custom-client:** replace Nexus with custom client builder UI ([#396](https://github.com/databk/rustdesk-console-web/issues/396)) ([1057200](https://github.com/databk/rustdesk-console-web/commit/1057200b6610d35fae9a46bfd1fa1c825b436d83))
* **devices:** surface hbbs presence mismatches ([#408](https://github.com/databk/rustdesk-console-web/issues/408)) ([a3da84a](https://github.com/databk/rustdesk-console-web/commit/a3da84a9163fb0a79e176ae674e03f9aefd6316e))
* **devices:** wire column sorting to the device list API ([#409](https://github.com/databk/rustdesk-console-web/issues/409)) ([42ec066](https://github.com/databk/rustdesk-console-web/commit/42ec06680f2121374f5ade2b2bfca5245f446a19))
* **locale:** add es-ES (Spanish) language support ([#424](https://github.com/databk/rustdesk-console-web/issues/424)) ([922a682](https://github.com/databk/rustdesk-console-web/commit/922a6820f9b560a1a0bacb65d910f11a4c090185))
* **settings:** add device clone isolation toggle to general settings ([#394](https://github.com/databk/rustdesk-console-web/issues/394)) ([09164c3](https://github.com/databk/rustdesk-console-web/commit/09164c3b534942e88f62ea5e504f6402122726cf))
* **strategy:** add 16 missing strategy-supported config options ([#404](https://github.com/databk/rustdesk-console-web/issues/404)) ([0b48e57](https://github.com/databk/rustdesk-console-web/commit/0b48e570907b244c0bf27c939c0531fe6c34d45f))
* **strategy:** only show strategy-supported options on strategy page ([#400](https://github.com/databk/rustdesk-console-web/issues/400)) ([a71473a](https://github.com/databk/rustdesk-console-web/commit/a71473acd793fe74b6dfec07ca582484fe861ae2))
* **web-client:** add view camera support ([#395](https://github.com/databk/rustdesk-console-web/issues/395)) ([9ede609](https://github.com/databk/rustdesk-console-web/commit/9ede6092f33ce38b046362f716eb806f2f3dc443))
* **web-client:** add WebRTC P2P transport with relay fallback ([#390](https://github.com/databk/rustdesk-console-web/issues/390)) ([79773d3](https://github.com/databk/rustdesk-console-web/commit/79773d3aeaf7f67bd6cb700b23212874b2e0a313))



# [1.7.0](https://github.com/databk/rustdesk-console-web/compare/1.6.1...1.7.0) (2026-10-18)


### Bug Fixes

* align frontend API types with backend definitions ([#348](https://github.com/databk/rustdesk-console-web/issues/348)) ([23acde8](https://github.com/databk/rustdesk-console-web/commit/23acde89810a2b7639a9e46b67731252652c9a9e))
* **ci:** use App token for release push ([#354](https://github.com/databk/rustdesk-console-web/issues/354)) ([42ba610](https://github.com/databk/rustdesk-console-web/commit/42ba6101d75d0714648f5a869a4a83bdca0252ae))
* **dashboard:** use dashboard.view permission, add device name search and CSV export ([#357](https://github.com/databk/rustdesk-console-web/issues/357)) ([3752ae2](https://github.com/databk/rustdesk-console-web/commit/3752ae29c8ddedaef1aa667e17f2ba33cf22bdac)), closes [#415](https://github.com/databk/rustdesk-console-web/issues/415)
* **login:** render alternative login methods below the Login button ([#369](https://github.com/databk/rustdesk-console-web/issues/369)) ([60e0b29](https://github.com/databk/rustdesk-console-web/commit/60e0b29e0e61e18ea9a8cc4f62025fe9f51710f2))


### Features

* add hbbs and hbbr management dashboard ([#353](https://github.com/databk/rustdesk-console-web/issues/353)) ([1191035](https://github.com/databk/rustdesk-console-web/commit/11910356a94b4c40683ebaa2b73a07048465a32f))
* add one-click coordinated system updates to the WebUI ([#352](https://github.com/databk/rustdesk-console-web/issues/352)) ([290dc24](https://github.com/databk/rustdesk-console-web/commit/290dc240bddc079e81091976f83c7a64b0933642))
* **login:** add forgot-password flow with reset page ([#371](https://github.com/databk/rustdesk-console-web/issues/371)) ([36db500](https://github.com/databk/rustdesk-console-web/commit/36db5008602795e7e4e6e7405c5ee0e239055037))
* **settings:** add web client and server management settings pages ([#373](https://github.com/databk/rustdesk-console-web/issues/373)) ([6965ed2](https://github.com/databk/rustdesk-console-web/commit/6965ed2dd43db67ee3fbd057de23ae3fc649d50c))
* **web-client:** add an experimental browser remote control client ([#351](https://github.com/databk/rustdesk-console-web/issues/351)) ([c9f0e89](https://github.com/databk/rustdesk-console-web/commit/c9f0e89028c64d9b68015c61a30b60ebbde7082d))


### Reverts

* Revert "chore(deps-dev): bump @umijs/max from 4.7.22 to 4.7.23 (#363)" (#364) ([3c2c41f](https://github.com/databk/rustdesk-console-web/commit/3c2c41f86cc66f229fbf01f439c7f68bf78c6e5a)), closes [#363](https://github.com/databk/rustdesk-console-web/issues/363) [#364](https://github.com/databk/rustdesk-console-web/issues/364)



