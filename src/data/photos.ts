/*
 * Equipment photos from Wikimedia Commons, keyed by listing id or "cat-<category id>".
 * Files: public/img/eq/<key>-640.webp and <key>-1280.webp, 3:2, center-cropped.
 * Photos show the brand and type, not the exact unit for sale.
 * Specified in docs/REFERENCE.md §5.4.
 */

export interface Photo
{
	readonly author: string;
	/** License short name as published on Commons, e.g. "CC BY-SA 4.0". */
	readonly license: string;
	/** Commons file page: original, full credit and license text. */
	readonly source: string;
}

export const PHOTOS: Readonly<Record<string, Photo>> = {
	"cat-montacargas": { author: "Orderinchaos", license: "CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Clark_GTS25_forklift_near_Perth_Station_2.jpg" },
	"cat-camiones": { author: "JoachimKohler-HB", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_Actros_2545_mit_Atlas_Ladekran.jpg" },
	"cat-tractores": { author: "MarcelX42", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:John_Deere_6M_185_Agritechnica_2025_(DSC06096).jpg" },
	"toyota-8fgcu25-2021": { author: "TaurusEmerald", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Toyota_Core_IC_Pneumatic_Forklift_Las_Vegas_2026.jpg" },
	"toyota-8fbe20u-2023": { author: "Leon Brooks", license: "Public domain", source: "https://commons.wikimedia.org/wiki/File:Toyota_forklift_vehicle.jpg" },
	"toyota-8hbw23-2022": { author: "Ktr101", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Electric_floor_pallet_jacks.jpg" },
	"crown-rr5700-2020": { author: "Marc Auledas Noguera (Auledas)", license: "CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Jungheinrich_forklift_in_a_builders_hardware_store_in_Girona.jpg" },
	"crown-wp3000-2024": { author: "Three-quarter-ten", license: "CC BY-SA 3.0", source: "https://commons.wikimedia.org/wiki/File:Electric_pallet_jack.jpg" },
	"crown-sx3000-2022": { author: "Rjluna2", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Crown_35sctt_observe.jpg" },
	"hyster-h50ft-2019": { author: "TaurusEmerald", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Hyster_50XT_Forklift_Las_Vegas_2025.jpg" },
	"hyster-h90ft-2021": { author: "Bob Adams from George, South Africa", license: "CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:Hyster_12-6_12T_forklift_(14924503044).jpg" },
	"hyster-n35zrs-2022": { author: "Raimond Spekking", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Besichtigung_ICE-Instandhaltungswerk_K%C3%B6ln-Nippes_Februar_2018-9450.jpg" },
	"yale-glp060vx-2023": { author: "High Contrast", license: "CC BY 3.0 de", source: "https://commons.wikimedia.org/wiki/File:Yale_forklift_-_2013.JPG" },
	"yale-mpb045-2021": { author: "Auledas", license: "CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Jungheinrich_pallet_jack_in_IKEA_Copenhagen.jpg" },
	"yale-nr035-2020": { author: "Raimond Spekking", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Besichtigung_ICE-Instandhaltungswerk_K%C3%B6ln-Nippes_Februar_2018-9451.jpg" },
	"clark-c25-2018": { author: "Chris Woodrich", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Clark_forklift_at_Cottingham_Tire,_Tilbury,_Ontario,_2026-09-07.jpg" },
	"clark-gts30-2022": { author: "Orderinchaos", license: "CC BY 4.0", source: "https://commons.wikimedia.org/wiki/File:Clark_GTS25_forklift_near_Perth_Station_1.jpg" },
	"mercedes-actros-2644-2020": { author: "JoachimKohler-HB", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_Actros_2543_Getr%C3%A4nkelastwagen_(2024).jpg" },
	"mercedes-atego-1726-2022": { author: "JoachimKohler-HB", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Mercedes-Benz_Atego_1630_mit_Meiller-Kipper_(Konstanz,_2025).jpg" },
	"hino-500-fc-2023": { author: "TTTNIS", license: "CC0", source: "https://commons.wikimedia.org/wiki/File:1988_Hino_Ranger_FD166BA.jpg" },
	"hino-700-2019": { author: "Sulthan Naufal", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Hino_Profia_700_(GIICOMVEC_2026).jpg" },
	"toyota-dyna-2021": { author: "JoachimKohler-HB", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Toyota_Dyna_D4D_in_Rapperswil-Jona_(2022).jpg" },
	"volvo-fh-460-2021": { author: "JoachimKohler-HB", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Volvo_FH_500_in_Frauenfeld.jpg" },
	"volvo-fm-380-2018": { author: "JoachimKohler-HB", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Milchtanklastzug_Volvo_FM_410_am_F%C3%A4hranl%C3%A4ger_in_Nes_(Ameland).jpg" },
	"vw-delivery-11180-2024": { author: "order_242 from Chile", license: "CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:Volkswagen_8.160_Delivery_2014_(14222118991).jpg" },
	"vw-constellation-24280-2020": { author: "order_242 from Chile", license: "CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:Volkswagen_17.280_Constellation_2014_(14225213874).jpg" },
	"john-deere-5075e-2022": { author: "Steffen Mokosch", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:John_Deere_5075E_at_Arold_Service_M%C3%BCnchenbernsdorf.jpg" },
	"john-deere-6110m-2023": { author: "MarcelX42", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:John_Deere_6M_145_Agritechnica_2025_(DSC06084).jpg" },
	"new-holland-tt75-2021": { author: "Bob Adams from Amanzimtoti, South Africa", license: "CC BY-SA 2.0", source: "https://commons.wikimedia.org/wiki/File:New_Holland_TT75_tractor_(19144791729).jpg" },
	"new-holland-t6180-2020": { author: "ezarate", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:TractorNewHollandTD5.110.jpg" },
	"deutz-fahr-5110-2022": { author: "JoachimKohler-HB", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Deutz-Fahr_Agrotron_5120C.jpg" },
	"deutz-fahr-agrofarm-100-2019": { author: "Dirk Pauluweit", license: "CC BY-SA 4.0", source: "https://commons.wikimedia.org/wiki/File:Deutz-Fahr_Agrofarm_100.jpg" },
};
