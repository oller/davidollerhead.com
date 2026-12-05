---
title: Cross-platform component libraries, trade-offs and approaches
date: 2026-12-05
description: Considering approaches for building cross-platform component libraries.
draft: true
---

I have this theory that if you lock a group of Frontend engineers in a room for long enough, they will inevitably come up with *another* component library.

On the web, at least, they are largely a solved problem. There are countless implementations to choose from, ranging from visually opinionated ([material UI](https://mui.com/material-ui/), [chakra-ui](https://chakra-ui.com/)) to unstyled and customizable ([Radix](https://www.radix-ui.com/), [shadcn/ui](https://ui.shadcn.com/)). Pick your requirements, pick your poison: an engineer is never short of starting points.

Component libraries are an enabling layer, not the product itself. In practice, they are a tax you pay on development so product teams can ship first-class experiences quickly. And as with any tax, you are incentivized to keep it as low as possible.

The problem gets much more interesting when you need true cross-platform support. Here, the trade-offs become more nuanced, while the upside for product velocity compounds.

For this post, let's assume we want to ship a component library across the web, iOS, and Android. We'll park [React Native](https://reactnative.dev/) for a moment, though we will come back to it.

There are plenty of tools in this space, each with its own trade-offs. Before looking at specific libraries, it helps to step back and look at the underlying models. Broadly, there are three main approaches:

### 1. Shared tokens and specs, separate native implementations

You share the design language, not the UI code. A single source of truth for design tokens (via [Style Dictionary](https://styledictionary.com/) or [Tokens Studio](https://tokens.studio/)) compiles into CSS variables, Swift constants, and [Jetpack Compose](https://developer.android.com/develop/ui/compose) theme objects, alongside shared component specs and API conventions. Each platform team then builds and maintains its own idiomatic library (Web, [SwiftUI](https://developer.apple.com/swiftui/)/[UIKit](https://developer.apple.com/documentation/uikit), Jetpack Compose).

This is how [Material Design 3](https://m3.material.io/), [Microsoft Fluent UI](https://developer.microsoft.com/fluentui), and most large-org design systems work. You get the best native UX, accessibility, and performance, at the highest tax: paying to implement every component three times and fighting behavioral drift across platforms.

### 2. Web-first (WebViews and hybrid shells)

You build the component library once using web technologies (HTML, CSS, JS, or Web Components) and ship it on iOS and Android inside WebViews, often styled to mimic platform conventions ([Ionic](https://ionicframework.com/), [Framework7](https://framework7.io/), or [Hotwire Native](https://native.hotwired.dev/)).

This gives you the lowest upfront tax, a single codebase, and web-speed updates. You pay for it in native feel: gestures, navigation, scrolling, startup overhead, and awkward bridges to native APIs.

### 3. Unified cross-platform UI layer (shared renderer or compiler)

You author components once in a single abstraction that either owns the rendering pipeline on a shared canvas ([Flutter](https://flutter.dev/), [Compose Multiplatform](https://www.jetbrains.com/lp/compose-multiplatform/)) or compiles to platform targets (React Native with [React Native for Web](https://necolas.github.io/react-native-web/) or [Tamagui](https://tamagui.dev/), or component compilers like [Mitosis](https://mitosis.builder.io/)).

You get high code reuse and visual consistency without WebView compromises on mobile. The cost is a much heavier architectural bet: ecosystem lock-in and compromises on at least one platform. On the web in particular, canvas-rendered frameworks tend to bring heavy bundles, weak SEO, and awkward browser ergonomics.

Unlike on the web, where a component library is just a dependency you drop into an app, unified UI layers tend to pull upward into owning your renderer, bundler, or entire app framework. That can work for a greenfield product, but it is a hard sell for a platform team serving existing web and native apps.

## Revisiting React Native and the "source of truth" problem

React Native for Web (RNW) and Tamagui are an interesting corner of that third approach because they try to compile one React codebase down to both native mobile and the DOM.

RNW treats React Native's core primitives (`<View>`, `<Text>`, `<Pressable>`) as a universal UI language and maps them to HTML and atomic CSS at runtime. Tamagui builds on this with an optimizing compiler that statically flattens component trees into plain `<div>`s, CSS variables, real `:hover` states, and media queries on the web, while hoisting static styles on native. It also adds adaptive escapes like `<Adapt>` so a Popover on web can become a native bottom sheet on mobile.

On paper, it is compelling. In practice, using React Native as your canonical UI language comes with a fundamental flaw: it makes the lowest common denominator your source of truth, and the web pays the price.

- **Layout and styling are capped by [Yoga](https://yogalayout.dev/).** React Native's layout engine is flexbox-only. You give up CSS Grid, subgrid, container queries, and pseudo-elements unless you punch web-only escape hatches.
- **Web semantics become opt-in.** On the web, `<button>`, `<a>`, `<form>`, keyboard navigation, and focus management are foundational. Starting from `<View>` and `<Text>` means bolting web semantics and accessibility back on rather than inheriting them.
- **Real components diverge anyway.** Buttons, stacks, and typography unify cleanly. The moment you hit navigation, menus, modals, date pickers, or virtualized lists, platform conventions split, and you end up back in `.web.tsx` and `.native.tsx` files.
- **The tax shifts to tooling.** Getting competitive web performance (SSR, hydration, bundle size) out of an RN-rooted system requires a complex compiler and dual bundler setup, which is its own ongoing maintenance cost. Meta-frameworks like [One](https://onestack.dev/) try to collapse that split with a single [Vite](https://vite.dev/) pipeline for web and React Native (plus direct SwiftUI and Jetpack Compose escape hatches), but that turns a component-library choice into an all-in app-framework bet.

The reason these tools start from React Native rather than HTML and CSS is asymmetry: mapping a small, strict subset onto the full power of the web is tractable, whereas mapping arbitrary HTML and CSS onto native views means rebuilding a browser engine.

Meta ran into this exact pushback and built **[React Strict DOM](https://github.com/facebook/react-strict-dom)** (paired with [StyleX](https://stylexjs.com/)) to flip the authoring syntax back to constrained web standards (`<html.div>`, standard CSS property names) that compile to both the DOM and React Native. It is a better direction, though outside of Meta it is nowhere near a realistic enterprise bet yet: it is still pre-1.0 (`0.0.x`), open-source maintenance has been slow, and gaps like `<svg>`, virtualization, and native accessibility mapping remain. Just as importantly, it still targets React Native on mobile, not SwiftUI or Jetpack Compose.

## Where that leaves large teams today

Once you genuinely need web alongside true native iOS and Android apps, there is still no credible "write once, ship everywhere" component library. Every shared-UI framework asks you to degrade at least one platform.

As a result, most large companies stop trying to unify rendered UI code and instead decide *which layer* to share:

- **Shared tokens and contracts (the default).** Accept the 3x UI build cost and automate everything around it: [W3C Design Tokens](https://www.designtokens.org/), Style Dictionary pipelines, [Figma Code Connect](https://developers.figma.com/docs/code-connect/), and shared prop APIs.
- **Hybrid by surface.** Keep flagship journeys 100% native, and drop web components into WebViews for long-tail, low-frequency flows like settings, billing, or help centers.
- **Native components with Server-Driven UI (SDUI).** Keep leaf components native on each platform, and share screen layout and composition from the backend. You still build `Button` three times, but you remove the coordination tax of shipping screens across three platforms and app store review cycles.
- **Shared headless logic, native rendering.** Move state machines, validation, and business rules into a shared core ([Kotlin Multiplatform](https://kotlinlang.org/multiplatform/), Rust, or shared specs) while keeping views idiomatic. You still write the UI three times, yet you stop behavioral drift, which is usually the hardest part to maintain.

Cross-platform component libraries are not a solved tooling problem where you just pick the right framework. Every option moves the tax somewhere else: duplicated native work, degraded UX on one platform, or heavy compiler and ecosystem lock-in. The real decision is choosing which layer is worth sharing for your org (tokens, logic, layout schemas, or rendered UI) and being honest about where you are willing to pay.
