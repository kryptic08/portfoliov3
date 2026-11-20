import type { Config } from "tailwindcss";

const svgToDataUri = require("mini-svg-data-uri");

const colors = require("tailwindcss/colors");
const {
  default: flattenColorPalette,
} = require("tailwindcss/lib/util/flattenColorPalette");

const config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
    "./data/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
  	container: {
  		center: true,
  		padding: '2rem',
  		screens: {
  			'2xl': '1400px'
  		}
  	},
  	extend: {
  		colors: {
  			black: {
  				'100': '#000814',
  				'200': 'rgba(20, 30, 50, 0.75)',
  				'300': 'rgba(240, 240, 240, 0.125)',
  				DEFAULT: '#000'
  			},
  			white: {
  				'100': '#BEC1DD',
  				'200': '#C1C2D3',
  				DEFAULT: '#FFF'
  			},
  			blue: {
  				'100': '#E4ECFF'
  			},
  			purple: '#CBACF9',
  			border: 'hsl(var(--border))',
  			input: 'hsl(var(--input))',
  			ring: 'hsl(var(--ring))',
  			background: 'hsl(var(--background))',
  			foreground: 'hsl(var(--foreground))',
  			primary: {
  				DEFAULT: 'hsl(var(--primary))',
  				foreground: 'hsl(var(--primary-foreground))'
  			},
  			secondary: {
  				DEFAULT: 'hsl(var(--secondary))',
  				foreground: 'hsl(var(--secondary-foreground))'
  			},
  			destructive: {
  				DEFAULT: 'hsl(var(--destructive))',
  				foreground: 'hsl(var(--destructive-foreground))'
  			},
  			muted: {
  				DEFAULT: 'hsl(var(--muted))',
  				foreground: 'hsl(var(--muted-foreground))'
  			},
  			accent: {
  				DEFAULT: 'hsl(var(--accent))',
  				foreground: 'hsl(var(--accent-foreground))'
  			},
  			popover: {
  				DEFAULT: 'hsl(var(--popover))',
  				foreground: 'hsl(var(--popover-foreground))'
  			},
  			card: {
  				DEFAULT: 'hsl(var(--card))',
  				foreground: 'hsl(var(--card-foreground))'
  			},
  			chart: {
  				'1': 'hsl(var(--chart-1))',
  				'2': 'hsl(var(--chart-2))',
  				'3': 'hsl(var(--chart-3))',
  				'4': 'hsl(var(--chart-4))',
  				'5': 'hsl(var(--chart-5))'
  			}
  		},
  		fontFamily: {
  			sans: [
  				'var(--font-geist-sans)', 'sans-serif'
  			],
  			mono: [
  				'var(--font-geist-mono)', 'monospace'
  			],
  			'inter-tight': [
  				'var(--font-inter-tight)', 'sans-serif'
  			],
  			'instrument-sans': [
  				'var(--font-instrument-sans)', 'sans-serif'
  			],
  			'instrument-serif': [
  				'var(--font-instrument-serif)', 'serif'
  			],
  			'jetbrains-mono': [
  				'var(--font-geist-mono)', 'monospace'
  			]
  		},
  		screens: {
  			xs: '360px',
  		},
  		boxShadow: {
  			glow: '0 0 15px 1px rgba(255, 255, 255, 0.2)',
  			'glow-light': '0 0 15px 1px rgba(0, 0, 0, 0.1)',
  		},
  		borderRadius: {
  			lg: 'var(--radius)',
  			md: 'calc(var(--radius) - 2px)',
  			sm: 'calc(var(--radius) - 4px)'
  		},
  		keyframes: {
  			'accordion-down': {
  				from: {
  					height: '0'
  				},
  				to: {
  					height: 'var(--radix-accordion-content-height)'
  				}
  			},
  			'accordion-up': {
  				from: {
  					height: 'var(--radix-accordion-content-height)'
  				},
  				to: {
  					height: '0'
  				}
  			},
  			spotlight: {
  				'0%': {
  					opacity: '0',
  					transform: 'translate(-72%, -62%) scale(0.5)'
  				},
  				'100%': {
  					opacity: '1',
  					transform: 'translate(-50%,-40%) scale(1)'
  				}
  			},
  			shimmer: {
  				from: {
  					backgroundPosition: '0 0'
  				},
  				to: {
  					backgroundPosition: '-200% 0'
  				}
  			},
  			moveHorizontal: {
  				'0%': {
  					transform: 'translateX(-50%) translateY(-10%)'
  				},
  				'50%': {
  					transform: 'translateX(50%) translateY(10%)'
  				},
  				'100%': {
  					transform: 'translateX(-50%) translateY(-10%)'
  				}
  			},
  			moveInCircle: {
  				'0%': {
  					transform: 'rotate(0deg)'
  				},
  				'50%': {
  					transform: 'rotate(180deg)'
  				},
  				'100%': {
  					transform: 'rotate(360deg)'
  				}
  			},
  			moveVertical: {
  				'0%': {
  					transform: 'translateY(-50%)'
  				},
  				'50%': {
  					transform: 'translateY(50%)'
  				},
  				'100%': {
  					transform: 'translateY(-50%)'
  				}
  			},
  			scroll: {
  				to: {
  					transform: 'translateX(calc(-50% - 0.5rem))'
  				}
  			},
  			'scroll-left': {
  				'0%': { transform: 'translateX(0)' },
  				'100%': { transform: 'translateX(calc(-100% / 3))' }
  			},
  			'scroll-right': {
  				'0%': { transform: 'translateX(calc(-100% / 3))' },
  				'100%': { transform: 'translateX(0)' }
  			},
  			shine: {
  				'0%': { transform: 'translateX(-200%)', opacity: '0' },
  				'20%': { opacity: '0.2' },
  				'80%': { opacity: '0.2' },
  				'100%': { transform: 'translateX(200%)', opacity: '0' }
  			},
  			'shine-button': {
  				'0%': { transform: 'translateX(-150%)', opacity: '0' },
  				'20%': { opacity: '0.2' },
  				'80%': { opacity: '0.2' },
  				'100%': { transform: 'translateX(150%)', opacity: '0' }
  			},
  			'glow-pulse': {
  				'0%, 100%': { opacity: '0.4' },
  				'50%': { opacity: '0.8' }
  			},
  			oscillate: {
  				'0%, 100%': { transform: 'rotate(-10deg)' },
  				'50%': { transform: 'rotate(10deg)' }
  			},
  			slideIn: {
  				'0%': { transform: 'translateX(100%)', opacity: '0' },
  				'100%': { transform: 'translateX(0)', opacity: '1' }
  			},
  			rubberBand: {
  				'0%': { transform: 'scale3d(1, 1, 1) translateX(100%)', opacity: '0' },
  				'30%': { transform: 'scale3d(1.25, 0.75, 1) translateX(0)', opacity: '1' },
  				'40%': { transform: 'scale3d(0.75, 1.25, 1)' },
  				'50%': { transform: 'scale3d(1.15, 0.85, 1)' },
  				'65%': { transform: 'scale3d(0.95, 1.05, 1)' },
  				'75%': { transform: 'scale3d(1.05, 0.95, 1)' },
  				'100%': { transform: 'scale3d(1, 1, 1)', opacity: '1' }
  			}
  		},
  		animation: {
  			'accordion-down': 'accordion-down 0.2s ease-out',
  			'accordion-up': 'accordion-up 0.2s ease-out',
  			spotlight: 'spotlight 2s ease .75s 1 forwards',
  			shimmer: 'shimmer 2s linear infinite',
  			first: 'moveVertical 30s ease infinite',
  			second: 'moveInCircle 20s reverse infinite',
  			third: 'moveInCircle 40s linear infinite',
  			fourth: 'moveHorizontal 40s ease infinite',
  			fifth: 'moveInCircle 20s ease infinite',
  			scroll: 'scroll var(--animation-duration, 40s) var(--animation-direction, forwards) linear infinite',
  			'scroll-left': 'scroll-left 30s linear infinite',
  			'scroll-right': 'scroll-right 30s linear infinite',
  			shine: 'shine 8s ease-in-out infinite',
  			'shine-button': 'shine-button 4s ease-in-out infinite',
  			'spin-slow': 'spin 6s linear infinite',
  			'glow-pulse': 'glow-pulse 2s ease-in-out infinite',
  			oscillate: 'oscillate 3s ease-in-out infinite',
  			slideIn: 'slideIn 0.3s ease-out forwards',
  			rubberBand: 'rubberBand 0.8s ease-out forwards'
  		}
  	}
  },
  plugins: [
    require("tailwindcss-animate"),
    addVariablesForColors,
    function ({ matchUtilities, theme }: any) {
      matchUtilities(
        {
          "bg-grid": (value: any) => ({
            backgroundImage: `url("${svgToDataUri(
              `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="100" height="100" fill="none" stroke="${value}"><path d="M0 .5H31.5V32"/></svg>`
            )}")`,
          }),
          "bg-grid-small": (value: any) => ({
            backgroundImage: `url("${svgToDataUri(
              `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="8" height="8" fill="none" stroke="${value}"><path d="M0 .5H31.5V32"/></svg>`
            )}")`,
          }),
          "bg-dot": (value: any) => ({
            backgroundImage: `url("${svgToDataUri(
              `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="16" height="16" fill="none"><circle fill="${value}" id="pattern-circle" cx="10" cy="10" r="1.6257413380501518"></circle></svg>`
            )}")`,
          }),
        },
        { values: flattenColorPalette(theme("backgroundColor")), type: "color" }
      );
    },
  ],
} satisfies Config;

function addVariablesForColors({ addBase, theme }: any) {
  let allColors = flattenColorPalette(theme("colors"));
  let newVars = Object.fromEntries(
    Object.entries(allColors).map(([key, val]) => [`--${key}`, val])
  );

  addBase({
    ":root": newVars,
  });
}

export default config;