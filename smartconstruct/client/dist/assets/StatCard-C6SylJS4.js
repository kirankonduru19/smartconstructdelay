import{j as s}from"./index-BDftlBJ0.js";import{T as m}from"./trending-up-aaf8Okra.js";import{c as e}from"./createLucideIcon-BXeHnogU.js";/**
 * @license lucide-react v0.395.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const p=e("Minus",[["path",{d:"M5 12h14",key:"1ays0h"}]]);/**
 * @license lucide-react v0.395.0 - ISC
 *
 * This source code is licensed under the ISC license.
 * See the LICENSE file in the root directory of this source tree.
 */const u=e("TrendingDown",[["polyline",{points:"22 17 13.5 8.5 8.5 13.5 2 7",key:"1r2t7k"}],["polyline",{points:"16 17 22 17 22 11",key:"11uiuu"}]]),j=({icon:r,value:i,label:n,trend:a,trendLabel:t,iconBg:d,iconColor:c})=>{const o=a>0?m:a<0?u:p,l=a>0?"trend-up":a<0?"trend-down":"trend-flat";return s.jsxs("div",{className:"stat-card",children:[r&&s.jsx("div",{className:"stat-card-icon",style:{background:d||"var(--primary-light)",color:c||"var(--primary-color)"},"aria-hidden":"true",children:r}),s.jsxs("div",{className:"stat-card-body",children:[s.jsx("div",{className:"stat-card-value",children:i}),s.jsx("div",{className:"stat-card-label",children:n}),t&&s.jsxs("div",{className:`stat-card-trend ${l}`,children:[s.jsx(o,{size:12,"aria-hidden":"true"}),t]})]})]})};export{j as S};
