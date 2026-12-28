/**
 * Neave the Wayfinder waist deep in the lagoon, waving, for the welcome. The
 * same drawing as the canoe hero (public/assets/hero-neave.svg), on the same
 * 1024 grid. Skin and hair come from --neave-skin and --neave-hair.
 */
import { dab } from "./brush";

export function NeaveWayfinder({ className = "" }: { className?: string }) {
  return (
    <svg className={`art ${className}`} viewBox="142 150 740 740" aria-hidden="true">
<g fill="var(--neave-hair)"><circle cx="398" cy="338" r="68"/><circle cx="446" cy="270" r="68"/><circle cx="512" cy="244" r="72"/><circle cx="580" cy="268" r="68"/><circle cx="630" cy="334" r="66"/><circle cx="378" cy="416" r="58"/><circle cx="648" cy="414" r="56"/><circle cx="394" cy="490" r="50"/><circle cx="632" cy="488" r="48"/><circle cx="424" cy="536" r="36"/><circle cx="604" cy="534" r="34"/></g>
<path fill="var(--neave-skin)" d="M482 480H542V556H482Z"/><path fill="#5A2338" opacity=".16" d="M482 506Q512 526 542 506V536Q512 552 482 532Z"/>
<g className="part-arm">
<path className="nw-skin-line" d="M590 574Q672 562 700 470" strokeWidth="44"/>
<g className="nw-skin-line" strokeWidth="17"><path d="M690 446L676 410M702 440L700 398M714 444L722 404M722 456L742 426M686 462L662 450"/></g><circle fill="var(--neave-skin)" cx="704" cy="458" r="27"/>
</g>
<path d="M430 540Q470 522 486 526Q512 546 538 526Q556 522 596 540Q622 552 626 588L596 604L652 830H372L426 604L398 588Q404 552 430 540Z" fill="#F2705F"/>
<path d="M560 528Q600 538 612 552Q624 566 626 588L596 604L652 830H572Q604 650 560 528Z" fill="#D9574B"/>
<path d="M486 526Q512 546 538 526L546 530Q512 562 478 530Z" fill="#FFE39A"/>
<path d="M415 628H604L616 670H403Z" fill="#3FB4B8"/><path d="M412 660L424 636L436 660ZM437 660L449 636L461 660ZM462 660L474 636L486 660ZM487 660L499 636L511 660ZM512 660L524 636L536 660ZM537 660L549 636L561 660ZM562 660L574 636L586 660ZM587 660L599 636L611 660Z" fill="#F4FBF9"/>
<path d="M398 700H626L630 712H394Z" fill="#FFC94A"/>
<path className="nw-skin-line" d="M428 584Q388 640 392 716" strokeWidth="44"/><circle fill="var(--neave-skin)" cx="394" cy="726" r="28"/>
<g className="part-head">
<circle fill="var(--neave-skin)" cx="396" cy="414" r="24"/><circle fill="var(--neave-skin)" cx="628" cy="414" r="24"/>
<path fill="var(--neave-skin)" d="M394 384C392 306 444 270 512 270S632 306 630 384C630 466 578 516 512 516S394 466 394 384Z"/>
<path fill="#5A2338" opacity=".16" d="M614 330Q632 356 630 392C628 468 578 516 512 516Q470 516 440 496Q560 500 596 424Q614 384 614 330Z"/>
<g fill="var(--neave-hair)"><circle cx="424" cy="326" r="40"/><circle cx="462" cy="300" r="40"/><circle cx="512" cy="288" r="42"/><circle cx="562" cy="300" r="40"/><circle cx="602" cy="328" r="38"/><circle cx="404" cy="362" r="26"/><circle cx="622" cy="362" r="24"/></g>
<path className="nw-line" d="M376 343.9a34 34 0 0 1 52 -43.8M419.6 277.7a36 36 0 0 1 64.8 -31.3M480.2 239.6a36 36 0 0 1 71.6 -7.2M547.3 249.1a30 30 0 0 1 57.3 17.7M375.3 427a28 28 0 0 1 25.4 -49.9M392.1 495.2a22 22 0 0 1 11.8 -42.4M447.7 316.6a22 22 0 0 1 40.5 -17.1M504 292a22 22 0 0 1 44 0M631.6 388.3a20 20 0 0 1 24.9 31.3" stroke="#FFE3CF" strokeWidth="7" opacity=".2"/>
<circle cx="438" cy="456" r="23" fill="#F2705F" opacity=".34"/><circle cx="586" cy="456" r="23" fill="#F2705F" opacity=".34"/>
<path className="nw-line" d="M446 384Q464 372 482 382M542 382Q560 372 578 384" stroke="#2E2230" strokeWidth="8"/>
<ellipse cx="466" cy="422" rx="14" ry="17" fill="#3A2A3D"/><ellipse cx="558" cy="422" rx="14" ry="17" fill="#3A2A3D"/>
<circle cx="471" cy="415" r="5.5" fill="#fff"/><circle cx="563" cy="415" r="5.5" fill="#fff"/>
<path className="nw-line" d="M503 446Q512 454 521 446" stroke="#5A2338" strokeWidth="6" opacity=".5"/>
<path className="nw-line" d="M478 468Q512 502 546 468" stroke="#3A2A3D" strokeWidth="8"/>
<g fill="#F2705F"><path transform="rotate(0 636 306)" d="M636 306Q604 286 610 262Q620 250 630 256Q636 246 644 256Q656 250 662 264Q666 288 636 306Z"/><path transform="rotate(72 636 306)" d="M636 306Q604 286 610 262Q620 250 630 256Q636 246 644 256Q656 250 662 264Q666 288 636 306Z"/><path transform="rotate(144 636 306)" d="M636 306Q604 286 610 262Q620 250 630 256Q636 246 644 256Q656 250 662 264Q666 288 636 306Z"/><path transform="rotate(216 636 306)" d="M636 306Q604 286 610 262Q620 250 630 256Q636 246 644 256Q656 250 662 264Q666 288 636 306Z"/><path transform="rotate(288 636 306)" d="M636 306Q604 286 610 262Q620 250 630 256Q636 246 644 256Q656 250 662 264Q666 288 636 306Z"/></g>
<path className="nw-line" d="M636 292L636 272M649.3 301.7L668.3 295.5M644.2 317.3L656 333.5M627.8 317.3L616 333.5M622.7 301.7L603.7 295.5" stroke="#C9473F" strokeWidth="5"/>
<circle cx="636" cy="306" r="12" fill="#FFC94A"/>
</g>
<ellipse cx="512" cy="812" rx="360" ry="46" fill="#BFE8E2" />
<ellipse cx="512" cy="812" rx="270" ry="33" fill="#7FD0CD" />
<path d={dab(390, 800, 190, 7, 0, -6) + dab(620, 806, 210, 7, 0, -6) + dab(500, 832, 180, 5, 0, -3) + dab(740, 826, 110, 5, 0, -3)} fill="#F4FBF9" />
    </svg>
  );
}
