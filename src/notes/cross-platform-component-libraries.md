---
title: The cross-platform component library tax
date: 2026-12-05
description: Every cross-platform component library moves the tax somewhere. The real choice is which layer to share.
---

I have this theory that if you lock a group of front-end engineers in a room for long enough, they will inevitably come up with *another* component library.

On the web, at least, the problem is largely solved. From visually opinionated ([Material UI](https://mui.com/material-ui/), [Chakra UI](https://chakra-ui.com/)) to unstyled primitives ([Radix](https://www.radix-ui.com/)) and copy-in-and-own code ([shadcn/ui](https://ui.shadcn.com/)), a web engineer is never short of starting points. Pick your requirements, pick your poison.

Cross-platform is where the fun stops.

Component libraries are a tax you pay so product teams can ship quickly without reinventing a button every sprint. On one platform, you pay it once. Across web, iOS, and Android, especially in an org with established native apps and teams, the question isn't how to eliminate the tax. It's where you're willing to pay it.

## Three approaches

Ignore the tooling for a moment. Almost every cross-platform setup falls into one of three models:

### 1. Shared tokens and specs, separate native implementations

You share the design language, not the UI code. A single source of truth for design tokens (via [Style Dictionary](https://styledictionary.com/) or [Tokens Studio](https://tokens.studio/)) compiles into CSS variables, Swift constants, and [Jetpack Compose](https://developer.android.com/develop/ui/compose) theme objects, alongside shared component specs and API conventions. Each platform team then builds its own idiomatic library (Web, [SwiftUI](https://developer.apple.com/swiftui/)/[UIKit](https://developer.apple.com/documentation/uikit), Jetpack Compose).

This is how [Material Design 3](https://m3.material.io/), [Microsoft Fluent UI](https://developer.microsoft.com/fluentui), and most large-org design systems work. You get native UX, accessibility, and performance with no compromises, in exchange for the steepest upkeep: building every component three times and telling real behavioural drift apart from legitimate platform differences.

### 2. Web-first (WebViews and hybrid shells)

You build the component library once using web technologies (HTML, CSS, JS, or Web Components) and ship it on iOS and Android inside WebViews, styled to mimic platform conventions ([Ionic](https://ionicframework.com/), [Framework7](https://framework7.io/)) or wrapped in native navigation shells ([Capacitor](https://capacitorjs.com/), [Hotwire Native](https://native.hotwired.dev/)).

One codebase and web-speed updates keep the upfront cost low. Users notice the discount in the details: gestures, navigation, scrolling physics, startup overhead, and brittle bridges to native APIs.

### 3. Unified cross-platform UI layer (shared renderer or compiler)

You author components once in a single abstraction that either draws onto a shared canvas ([Flutter](https://flutter.dev/), [Compose Multiplatform](https://www.jetbrains.com/lp/compose-multiplatform/)) or compiles onto each platform's primitives ([React Native](https://reactnative.dev/) with [React Native for Web](https://necolas.github.io/react-native-web/) or [Tamagui](https://tamagui.dev/)).

You get high code reuse and visual consistency without WebView compromises on mobile, in exchange for ecosystem lock-in and trade-offs on at least one platform. On the web, canvas-rendered frameworks tend to fight the browser itself, bringing heavy bundles, weak SEO, and awkward text selection and accessibility.

Unlike a web component library, which is just a dependency you drop into an app, unified UI layers pull upward until they own your renderer, bundler, or entire app framework. That can work for a greenfield product. For a platform team serving existing web and native apps, it's a harder sell. Before you even hit technical limits, you hit an organisational one: ask a SwiftUI engineer to debug a cross-platform bundler or bridge and they will quietly route around the library and write their own anyway.

## React Native and the "source of truth" problem

Whenever a web-heavy org stares down that 3x build cost, someone inevitably pitches React Native as the shortcut. React Native for Web (RNW) and Tamagui sit in an appealing corner of Approach 3: one React codebase targeting both native mobile and the DOM.

RNW treats React Native's core primitives (`<View>`, `<Text>`, `<Pressable>`) as a universal UI language and maps them to HTML and atomic CSS at runtime. Tamagui builds on this with an optimising compiler that statically flattens component trees into plain `<div>`s, CSS variables, real `:hover` states, and media queries on the web, while hoisting static styles on native. It also adds adaptive escapes like `<Adapt>` so a Popover can become a bottom sheet on touch devices.

It reads well in an RFC. In production, treating React Native as your canonical UI language has a fundamental flaw: the lowest common denominator becomes your source of truth, and the web pays for it.

- **Layout and styling are capped by React Native's subset.** [Yoga](https://yogalayout.dev/) and React Native's style model implement a narrow slice of CSS: no cascade, no container queries, and no pseudo-elements unless you punch web-only escape hatches.
- **Web semantics become opt-in.** On the web, `<button>`, `<a>`, `<form>`, keyboard navigation, and focus management come for free. Starting from `<View>` and `<Text>` means bolting semantics and accessibility back on instead of inheriting them.
- **Real components diverge anyway.** Buttons, stacks, and typography unify cleanly. The moment you hit navigation, menus, modals, date pickers, or virtualised lists, platform conventions split, and you end up back in `.web.tsx` and `.native.tsx` files. And that split is usually the right call: users want shared brand and intent, not identical widgets that feel slightly wrong on every platform.
- **Tooling becomes its own product.** Getting competitive web performance (SSR, hydration, bundle size) out of an RN-rooted system takes a complex compiler and dual-bundler setup. Meta-frameworks like [One](https://onestack.dev/) try to collapse that split with a single [Vite](https://vite.dev/) pipeline (plus direct SwiftUI and Jetpack Compose escape hatches), which turns a component-library choice into an all-in app-framework bet.

These tools start from React Native rather than HTML and CSS because of asymmetry: mapping a small, strict subset onto the full web is tractable, whereas mapping arbitrary HTML and CSS onto native views means rebuilding a browser engine.

Meta hit the same wall and built **[React Strict DOM](https://github.com/facebook/react-strict-dom)** (paired with [StyleX](https://stylexjs.com/)) to flip the authoring syntax back to a strict subset of web standards (`<html.div>`, standard CSS property names) that compiles to both the DOM and React Native. The subset ceiling remains, so the asymmetry is still there, but at least the web stops feeling like a foreign target. Outside Meta, though, it's still pre-1.0 (`0.0.x`) with real gaps (`<svg>`, virtualisation, native accessibility mapping), and it still targets React Native on mobile rather than SwiftUI or Jetpack Compose.

## Where that leaves large teams today

If you genuinely need web alongside native iOS and Android apps, there is still no credible "write once, ship everywhere" component library. Every shared-UI framework asks you to degrade at least one platform, or re-platform your existing apps to fit it.

Most large orgs stop trying to unify rendered UI code and instead decide *which layer* is actually worth sharing:

- **Tokens, contracts, and generated native code (the default).** Lean into Approach 1 and automate everything around the 3x build: the [Design Tokens Community Group](https://www.designtokens.org/) (DTCG) format, [Figma Code Connect](https://developers.figma.com/docs/code-connect/), and shared prop APIs. This is also where coding agents help most: tokens, specs, and Code Connect mappings give them the context to draft idiomatic SwiftUI, Compose, and web components, turning boilerplate into code review.
- **Hybrid by surface.** Keep flagship journeys 100% native, and drop in WebViews for long-tail, low-frequency flows like settings, billing, or help centres. You run two stacks, and the seams still show wherever a native screen hands off to a WebView.
- **Native components with Server-Driven UI (SDUI).** Keep leaf components native on each platform, and drive screen layout and composition from the backend. You still build `Button` three times, but you dodge the coordination cost of shipping screens across three platforms and app store reviews. The burden moves to the schema: older app versions must keep rendering new payloads, and your backend is now part of your UI.
- **Shared headless logic, native views.** Move domain logic, validation, and state machines into a shared core ([Kotlin Multiplatform](https://kotlinlang.org/multiplatform/) or Rust) while keeping views idiomatic. It sits a layer below UI primitives, yet it kills the behavioural bugs that hurt most across platforms. The catch is the boundary: per-platform bindings, and a lukewarm web story via JS or Wasm builds that few web teams want to own.

Agents make writing a component three times cheaper, not free: three generated implementations will drift just as reliably as three hand-written ones unless conformance tests or visual diffs against shared fixtures hold them to the same spec. Stop hunting for the framework that erases the tax. Pick the layer worth sharing for your org (tokens, logic, layout schemas, or rendered UI), and be honest about who gets the bill.
