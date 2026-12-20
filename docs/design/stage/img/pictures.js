// Written by make-images.mjs from the render data. All numbers are shares of the 2:3 camera frame:
// box is [left, top, width, height] of a picture, extent is the outline of what stands at rest, mid and size
// describe the lit muscle, pin is where its pin stands, hidden says how much of the muscle shows from that side.
window.STAGE_PICTURES = {
  body: {
    views: {
      front: {
        rest: {
          src: "img/body-front-rest.webp",
          box: [0, 0, 1, 1],
        },
        lit: {
          src: "img/body-front-biceps.webp",
          box: [0, 0, 1, 1],
        },
        mid: [0.6516, 0.3099],
        pin: [0.6474, 0.2811],
        size: [0.0544, 0.1309],
        hidden: "",
        extent: [0.2357, 0.04, 0.4936, 0.9181],
        detail: {
          src: "img/body-front-biceps-close.webp",
          box: [0.331, 0.094, 0.61, 0.4],
        },
      },
      back: {
        rest: {
          src: "img/body-back-rest.webp",
          box: [0, 0, 1, 1],
        },
        lit: {
          src: "img/body-back-biceps.webp",
          box: [0, 0, 1, 1],
        },
        mid: [0.3649, 0.3014],
        pin: [0.3656, 0.2897],
        size: [0.0125, 0.0533],
        hidden: "hardly",
        extent: [0.285, 0.0386, 0.4857, 0.911],
      },
      left: {
        rest: {
          src: "img/body-left-rest.webp",
          box: [0, 0, 1, 1],
        },
        lit: {
          src: "img/body-left-biceps.webp",
          box: [0, 0, 1, 1],
        },
        mid: [0.5644, 0.3062],
        pin: [0.5624, 0.2807],
        size: [0.038, 0.1162],
        hidden: "",
        extent: [0.3543, 0.0395, 0.2736, 0.9186],
        detail: {
          src: "img/body-left-biceps-close.webp",
          box: [0.244, 0.094, 0.61, 0.4],
        },
      },
      right: {
        rest: {
          src: "img/body-right-rest.webp",
          box: [0, 0, 1, 1],
        },
        lit: {
          src: "img/body-right-biceps.webp",
          box: [0, 0, 1, 1],
        },
        mid: [0.5504, 0.2963],
        pin: [0.5504, 0.2963],
        size: [0, 0],
        hidden: "fully",
        extent: [0.3721, 0.0395, 0.2736, 0.9186],
      },
    },
    reflection: {
      src: "img/body-front-reflection.webp",
      box: [0, 0.89, 1, 0.34],
    },
  },
  arm: {
    views: {
      front: {
        rest: {
          src: "img/arm-front-rest.webp",
          box: [0.426, 0.157, 0.34, 0.441],
        },
        lit: {
          src: "img/arm-front-biceps.webp",
          box: [0.426, 0.157, 0.34, 0.441],
        },
        mid: [0.6519, 0.3064],
        pin: [0.6462, 0.2762],
        size: [0.0544, 0.1376],
        hidden: "",
        extent: [0.4485, 0.169, 0.2811, 0.4174],
        detail: {
          src: "img/arm-front-biceps-close.webp",
          box: [0.331, 0.094, 0.61, 0.4],
        },
        region: [0.426, 0.157, 0.34, 0.441],
      },
      back: {
        rest: {
          src: "img/arm-back-rest.webp",
          box: [0.242, 0.154, 0.33, 0.428],
        },
        lit: {
          src: "img/arm-back-biceps.webp",
          box: [0.242, 0.154, 0.33, 0.428],
        },
        mid: [0.3683, 0.2976],
        pin: [0.3701, 0.2842],
        size: [0.019, 0.0613],
        hidden: "hardly",
        extent: [0.2854, 0.1677, 0.2651, 0.4017],
        region: [0.242, 0.154, 0.33, 0.428],
      },
      left: {
        rest: {
          src: "img/arm-left-rest.webp",
          box: [0.382, 0.156, 0.275, 0.447],
        },
        lit: {
          src: "img/arm-left-biceps.webp",
          box: [0.382, 0.156, 0.275, 0.447],
        },
        mid: [0.5647, 0.3061],
        pin: [0.5627, 0.2806],
        size: [0.0379, 0.1162],
        hidden: "",
        extent: [0.4109, 0.1683, 0.2166, 0.4224],
        detail: {
          src: "img/arm-left-biceps-close.webp",
          box: [0.244, 0.094, 0.61, 0.4],
        },
        region: [0.382, 0.156, 0.275, 0.447],
      },
      right: {
        rest: {
          src: "img/arm-right-rest.webp",
          box: [0.402, 0.156, 0.256, 0.424],
        },
        lit: {
          src: "img/arm-right-biceps.webp",
          box: [0.402, 0.156, 0.256, 0.424],
        },
        mid: [0.5452, 0.2926],
        pin: [0.551, 0.2613],
        size: [0.0329, 0.1426],
        hidden: "hardly",
        extent: [0.4225, 0.1683, 0.2236, 0.3997],
        region: [0.402, 0.156, 0.256, 0.424],
      },
    },
  },
  limbs: {
    front: {
      right: {
        src: "img/limb-front-biceps.webp",
        box: [0.48, 0.176, 0.286, 0.422],
        mid: [0.6519, 0.3064],
        pin: [0.6462, 0.2763],
        size: [0.0544, 0.1376],
        hidden: "",
      },
      named: {
        src: "img/limb-front-brachialis.webp",
        box: [0.48, 0.176, 0.286, 0.422],
        mid: [0.6654, 0.3199],
        pin: [0.6649, 0.2956],
        size: [0.0444, 0.1106],
        hidden: "",
      },
    },
    back: {
      right: {
        src: "img/limb-back-biceps.webp",
        box: [0.242, 0.177, 0.278, 0.405],
        mid: [0.3683, 0.2976],
        pin: [0.37, 0.2842],
        size: [0.019, 0.0613],
        hidden: "hardly",
      },
      named: {
        src: "img/limb-back-brachialis.webp",
        box: [0.242, 0.177, 0.278, 0.405],
        mid: [0.3553, 0.3337],
        pin: [0.3585, 0.3265],
        size: [0.008, 0.0323],
        hidden: "fully",
      },
    },
    left: {
      right: {
        src: "img/limb-left-biceps.webp",
        box: [0.453, 0.174, 0.204, 0.429],
        mid: [0.5645, 0.3061],
        pin: [0.5627, 0.2806],
        size: [0.0374, 0.1162],
        hidden: "",
      },
      named: {
        src: "img/limb-left-brachialis.webp",
        box: [0.453, 0.174, 0.204, 0.429],
        mid: [0.5819, 0.3132],
        pin: [0.5834, 0.2912],
        size: [0.0294, 0.0999],
        hidden: "",
      },
    },
    right: {
      right: {
        src: "img/limb-right-biceps.webp",
        box: [0.418, 0.178, 0.24, 0.402],
        mid: [0.5452, 0.2881],
        pin: [0.5412, 0.2546],
        size: [0.0329, 0.1515],
        hidden: "",
      },
      named: {
        src: "img/limb-right-brachialis.webp",
        box: [0.418, 0.178, 0.24, 0.402],
        mid: [0.537, 0.3152],
        pin: [0.535, 0.2946],
        size: [0.0274, 0.0939],
        hidden: "",
      },
    },
  },
  frame: {
    head: 0.0384,
    floor: 0.945,
    ratio: 0.6666666666666666,
  },
};
