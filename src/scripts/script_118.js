
(function(){const N=window.DocklineNationalRail, I=window.DocklineRailInterlocking293;if(!N||!I)return;const original=N.toggleSwitch;N.toggleSwitch=function(tile){if(I.locked(tile))return {ok:false,reason:'Interlocking: point machine locked by active movement authority'};const r=original.call(N,tile);if(r?.ok)I.nativeSwitch(tile);return r;};})();
