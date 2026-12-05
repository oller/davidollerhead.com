---
title: The cross-platform component library tax
date: 2026-12-05
description: Every cross-platform component library moves the tax somewhere. The real choice is which layer to share.
---

I have this theory that if you lock a group of front-end engineers in a room for long enough, they will inevitably come up with *another* component library.

On the web, at least, they are largely a solved problem. There are countless implementations to choose from, ranging from visually opinionated ([Material UI](https://mui.com/material-ui/), [Chakra UI](https://chakra-ui.com/)) to unstyled primitives ([Radix](https://www.radix-ui.com/)) and copy-in-and-own code ([shadcn/ui](https://ui.shadcn.com/)). Pick your requirements, pick your poison: an engineer is never short of starting points.

Cross-platform is where the problem goes from trivial plug and play, to a smorgasbord of trade-offs.

Component libraries are an enabling layer, not the product itself. In practice, they are a tax you pay on development so product teams can ship first-class experiences quickly. And as with any tax, you are incentivised to keep it as low as possible.

For this post, let's assume we want to ship a component library across the web, iOS, and Android, and that, like most large orgs, we already have established web and native apps (and teams) to serve.

## Three approaches

Let's ignore the tooling for a moment. Almost every cross-platform setup falls into one of three models:

### 1. Shared tokens and specs, separate native implementations

You share the design language, not the UI code. A single source of truth for design tokens (via [Style Dictionary](https://styledictionary.com/) or [Tokens Studio](https://tokens.studio/)) compiles into CSS variables, Swift constants, and [Jetpack Compose](https://developer.android.com/develop/ui/compose) theme objects, alongside shared component specs and API conventions. Each platform team then builds and maintains its own idiomatic library (Web, [SwiftUI](https://developer.apple.com/swiftui/)/[UIKit](https://developer.apple.com/documentation/uikit), Jetpack Compose).

This is how [Material Design 3](https://m3.material.io/), [Microsoft Fluent UI](https://developer.microsoft.com/fluentui), and most large-org design systems work. You get the best native UX, accessibility, and performance, at the highest tax: paying to implement every component three times and telling real behavioural drift apart from legitimate platform differences.

### 2. Web-first (WebViews and hybrid shells)

You build the component library once using web technologies (HTML, CSS, JS, or Web Components) and ship it on iOS and Android inside WebViews, often styled to mimic platform conventions ([Ionic](https://ionicframework.com/), [Framework7](https://framework7.io/)) or wrapped in native navigation shells ([Capacitor](https://capacitorjs.com/), [Hotwire Native](https://native.hotwired.dev/)).

This gives you the lowest upfront tax, a single codebase, and web-speed updates. You pay for it in native feel: gestures, navigation, scrolling, startup overhead, and awkward bridges to native APIs.

### 3. Unified cross-platform UI layer (shared renderer or compiler)

You author components once in a single abstraction that either owns the rendering pipeline on a shared canvas ([Flutter](https://flutter.dev/), [Compose Multiplatform](https://www.jetbrains.com/lp/compose-multiplatform/)) or maps onto each platform's own primitives ([React Native](https://reactnative.dev/) with [React Native for Web](https://necolas.github.io/react-native-web/) or [Tamagui](https://tamagui.dev/)).

You get high code reuse and visual consistency without WebView compromises on mobile. The cost is a much heavier architectural bet: ecosystem lock-in and compromises on at least one platform. On the web in particular, canvas-rendered frameworks tend to bring heavy bundles, weak SEO, and awkward browser ergonomics.

Unlike on the web, where a component library is just a dependency you drop into an app, unified UI layers tend to pull upward into owning your renderer, bundler, or entire app framework. That can work for a greenfield product, but it is a hard sell for a platform team serving existing web and native apps. Before you even hit technical limits, you hit an organisational one: ask a SwiftUI engineer to debug a cross-platform bundler or bridge and they will quietly route around the library and write their own anyway.

## Revisiting React Native and the "source of truth" problem

Whenever a web-heavy org stares down that 3x build cost, someone inevitably pitches React Native as the shortcut. React Native for Web (RNW) and Tamagui are an interesting corner of that third approach because they try to run one React codebase on both native mobile and the DOM.

RNW treats React Native's core primitives (`<View>`, `<Text>`, `<Pressable>`) as a universal UI language and maps them to HTML and atomic CSS at runtime. Tamagui builds on this with an optimising compiler that statically flattens component trees into plain `<div>`s, CSS variables, real `:hover` states, and media queries on the web, while hoisting static styles on native. It also adds adaptive escapes like `<Adapt>` so a Popover can become a bottom sheet on touch devices.

On paper, it is compelling. In practice, using React Native as your canonical UI language comes with a fundamental flaw: it makes the lowest common denominator your source of truth, and the web pays the price.

- **Layout and styling are capped by [Yoga](https://yogalayout.dev/).** Yoga and React Native's style model implement a narrow slice of CSS: no cascade, no container queries, and no pseudo-elements unless you punch web-only escape hatches.
- **Web semantics become opt-in.** On the web, `<button>`, `<a>`, `<form>`, keyboard navigation, and focus management are foundational. Starting from `<View>` and `<Text>` means bolting web semantics and accessibility back on rather than inheriting them.
- **Real components diverge anyway.** Buttons, stacks, and typography unify cleanly. The moment you hit navigation, menus, modals, date pickers, or virtualised lists, platform conventions split, and you end up back in `.web.tsx` and `.native.tsx` files. And that split is usually the right call: users want shared brand and intent, not identical widgets that feel slightly wrong on every platform.
- **The tax shifts to tooling.** Getting competitive web performance (SSR, hydration, bundle size) out of an RN-rooted system requires a complex compiler and dual bundler setup, which is its own ongoing maintenance cost. Meta-frameworks like [One](https://onestack.dev/) try to collapse that split with a single [Vite](https://vite.dev/) pipeline for web and React Native (plus direct SwiftUI and Jetpack Compose escape hatches), but that turns a component-library choice into an all-in app-framework bet.

The reason these tools start from React Native rather than HTML and CSS is asymmetry: mapping a small, strict subset onto the full power of the web is tractable, whereas mapping arbitrary HTML and CSS onto native views means rebuilding a browser engine.

Meta hit the same wall and built **[React Strict DOM](https://github.com/facebook/react-strict-dom)** (paired with [StyleX](https://stylexjs.com/)) to flip the authoring syntax back to a strict subset of web standards (`<html.div>`, standard CSS property names) that compiles to both the DOM and React Native. The subset ceiling remains, so the asymmetry is still there, but at least the web stops feeling like a foreign target. Outside of Meta, though, it is nowhere near a realistic enterprise bet yet: it is still pre-1.0 (`0.0.x`), and gaps like `<svg>`, virtualisation, and native accessibility mapping remain. Just as importantly, it still targets React Native on mobile, not SwiftUI or Jetpack Compose.

## Where that leaves large teams today

Once you genuinely need web alongside true native iOS and Android apps, there is still no credible "write once, ship everywhere" component library. Every shared-UI framework asks you to degrade at least one platform.

As a result, most large companies stop trying to unify rendered UI code and instead decide *which layer* to share:

- **Shared tokens and contracts (the default).** Lean into Approach 1 and automate everything around the 3x UI build cost: the [Design Tokens Community Group](https://www.designtokens.org/) (DTCG) format, [Figma Code Connect](https://developers.figma.com/docs/code-connect/), and shared prop APIs. This is also where agentic generation helps most: tokens, specs, and Code Connect mappings are exactly the structured context agents need to draft idiomatic SwiftUI, Compose, and web implementations, shifting much of that 3x from writing code to reviewing it.
- **Hybrid by surface.** Keep flagship journeys 100% native, and serve web-built screens in WebViews for long-tail, low-frequency flows like settings, billing, or help centres. The tax is running two stacks, and the seams show wherever a native screen hands off to a WebView.
- **Native components with Server-Driven UI (SDUI).** Keep leaf components native on each platform, and share screen layout and composition from the backend. You still build `Button` three times, but you remove the coordination tax of shipping screens across three platforms and app store review cycles. The tax moves to the schema: every layout must stay renderable by app versions already in users' hands, and your backend is now part of your UI.
- **Shared headless logic, native rendering.** Move state machines, validation, and business rules into a shared core ([Kotlin Multiplatform](https://kotlinlang.org/multiplatform/) or Rust) while keeping views idiomatic. It sits a layer below UI primitives rather than inside a component library: you still write the UI three times, yet you stop behavioural drift, which is usually the hardest part to maintain. The tax is the boundary: bindings into each platform, and a weaker web story, since KMP and Rust reach the browser via JS or Wasm builds that few web teams want to own.

Agents make writing a component three times cheaper, not free: three generated implementations will drift just as reliably as three hand-written ones unless conformance tests or visual diffs against shared fixtures hold them to the same spec. Stop hunting for the framework that erases the tax. Pick the layer worth sharing for your org (tokens, logic, layout schemas, or rendered UI), and be honest about who gets the dreaded brown letter.
