# Agent tests — Stryker mutation summary

| file | killed | timeout | survived | no coverage | score % |
|---|---|---|---|---|---|
| identity.js | 56 | 0 | 6 | 0 | 90.32 |
| order.js | 155 | 0 | 10 | 0 | 93.94 |
| payment.js | 71 | 0 | 2 | 0 | 97.26 |
| pricing.js | 99 | 0 | 7 | 1 | 92.52 |
| promo.js | 36 | 0 | 2 | 0 | 94.74 |
| settlement.js | 75 | 0 | 3 | 0 | 96.15 |
| slots.js | 105 | 0 | 14 | 0 | 88.24 |
| suspension.js | 35 | 0 | 4 | 0 | 89.74 |
| wallet.js | 89 | 0 | 4 | 0 | 95.7 |
| **total** | 721 | 0 | 52 | 1 | **93.15** |

## Survived / no-coverage mutants

- identity.js:19 Regex → /[A-Z]\d{8}$/ [Survived]
- identity.js:19 Regex → /^[A-Z]\d{8}/ [Survived]
- identity.js:31 Regex → /[A-Z]\d{9}$/ [Survived]
- identity.js:31 Regex → /^[A-Z]\d{9}/ [Survived]
- identity.js:35 ArithmeticOperator → a - x * w[i] [Survived]
- identity.js:4 StringLiteral → "" [Survived]
- order.js:25 StringLiteral → `` [Survived]
- order.js:32 ConditionalExpression → true [Survived]
- order.js:46 StringLiteral → "Stryker was here!" [Survived]
- order.js:48 Regex → /^NTUSTEATS:(.+)/ [Survived]
- order.js:48 Regex → /NTUSTEATS:(.+)$/ [Survived]
- order.js:51 Regex → /[A-Z]\d{3}$/i [Survived]
- order.js:54 BooleanLiteral → true [Survived]
- order.js:58 BooleanLiteral → true [Survived]
- order.js:59 BooleanLiteral → true [Survived]
- order.js:15 StringLiteral → "" [Survived]
- payment.js:17 ConditionalExpression → true [Survived]
- payment.js:20 ConditionalExpression → true [Survived]
- pricing.js:24 ArrayDeclaration → ["Stryker was here"] [NoCoverage]
- pricing.js:39 ArrayDeclaration → ["Stryker was here"] [Survived]
- pricing.js:41 BooleanLiteral → true [Survived]
- pricing.js:42 BooleanLiteral → true [Survived]
- pricing.js:43 LogicalOperator → usePick4 || pick4.length === 4 [Survived]
- pricing.js:43 ConditionalExpression → true [Survived]
- pricing.js:44 BooleanLiteral → true [Survived]
- pricing.js:58 MethodExpression → g.items.every(it => it.id === addonId) [Survived]
- promo.js:15 ArithmeticOperator → at.getHours() * 60 - at.getMinutes() [Survived]
- promo.js:19 ArithmeticOperator → h * 60 - mm [Survived]
- settlement.js:44 ConditionalExpression → true [Survived]
- settlement.js:4 StringLiteral → "" [Survived]
- settlement.js:4 StringLiteral → "" [Survived]
- slots.js:11 StringLiteral → `` [Survived]
- slots.js:45 ArrowFunction → () => undefined [Survived]
- slots.js:10 ConditionalExpression → true [Survived]
- slots.js:10 LogicalOperator → !Number.isInteger(h) && !Number.isInteger(m) [Survived]
- slots.js:10 BooleanLiteral → Number.isInteger(h) [Survived]
- slots.js:10 BooleanLiteral → Number.isInteger(m) [Survived]
- slots.js:10 EqualityOperator → h >= 0 [Survived]
- slots.js:10 EqualityOperator → h <= 23 [Survived]
- slots.js:10 EqualityOperator → m <= 0 [Survived]
- slots.js:10 EqualityOperator → m >= 0 [Survived]
- slots.js:10 EqualityOperator → m <= 59 [Survived]
- slots.js:23 StringLiteral → "" [Survived]
- slots.js:24 MethodExpression → w [Survived]
- slots.js:24 StringLiteral → "" [Survived]
- suspension.js:14 ArrayDeclaration → ["Stryker was here"] [Survived]
- suspension.js:16 EqualityOperator → t - x <= 30 * DAY [Survived]
- suspension.js:20 ArrayDeclaration → ["Stryker was here"] [Survived]
- suspension.js:29 EqualityOperator → now <= status.suspendedUntil [Survived]
- wallet.js:21 StringLiteral → "" [Survived]
- wallet.js:50 BooleanLiteral → true [Survived]
- wallet.js:51 BooleanLiteral → true [Survived]
- wallet.js:52 BooleanLiteral → true [Survived]
