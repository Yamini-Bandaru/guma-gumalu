import { count } from 'drizzle-orm';
import { db } from './index.ts';
import {
  adminUsers,
  galleryImages,
  menuCategories,
  menuItems,
  restaurantSettings,
  rewards,
  todaysSpecials,
} from './schema.ts';

const IMG = {
  heroBiryani: '/assets/food/biryani_nawabi.jpg',
  ulavacharu: '/assets/food/biryani_boneless.jpg',
  starterNonVeg: '/assets/food/chicken_pepper.jpg',
  seafood: '/assets/food/prawn_fry.jpg',
  prawnsBiryani: '/assets/food/biryani_prawns.jpg',
  vegSpread: '/assets/food/curry_malai_paneer.jpg',
  interiorBooth: '/assets/aistudio/Screenshot_2026-12-17_164711_b3f2eeba.png',
  interiorDining: '/assets/aistudio/image_fdcdcbe0.png',
};

interface SeedCategory {
  name: string;
  slug: string;
  sortOrder: number;
  items: Array<{
    name: string;
    priceInr: number;
    isVeg: boolean;
    description?: string;
    isBestseller?: boolean;
    isChefSpecial?: boolean;
    isPricePending?: boolean;
    isAvailable?: boolean;
    imageUrl?: string;
  }>;
}

const VERIFIED_MENU: SeedCategory[] = [
  {
    name: 'Non-Veg Biryani',
    slug: 'non-veg-biryani',
    sortOrder: 1,
    items: [
      {
        name: 'Gumagumalu Spl Chicken Biryani',
        priceInr: 330,
        isVeg: false,
        isChefSpecial: true,
        isBestseller: true,
        description: 'House signature layered basmati biryani crafted with aromatic Andhra spices and succulent spiced chicken.',
        imageUrl: '/assets/food/biryani_nawabi.jpg',
      },
      {
        name: 'Ulavacharu Chicken Biryani',
        priceInr: 320,
        isVeg: false,
        isBestseller: true,
        isChefSpecial: true,
        description: 'Traditional slow-simmered horsegram ulavacharu infused into fragrant biryani rice with spiced chicken.',
        imageUrl: '/assets/food/biryani_boneless.jpg',
      },
      {
        name: 'Chicken Tikka Biryani',
        priceInr: 300,
        isVeg: false,
        isBestseller: true,
        description: 'Char-grilled smoky chicken tikka pieces folded into saffron-kissed long-grain dum biryani.',
        imageUrl: '/assets/food/biryani_hyd.jpg',
      },
      {
        name: 'Gongura Chicken Biryani',
        priceInr: 300,
        isVeg: false,
        isChefSpecial: true,
        description: 'Tangy Andhra gongura sorrel leaves blended with roasted spices and tender chicken over dum rice.',
        imageUrl: '/assets/food/biryani_godavari.jpg',
      },
      { name: 'Chicken Dum Biryani', priceInr: 250, isVeg: false, description: 'Classic Hyderabadi-style slow dum biryani with tender bone-in chicken.', imageUrl: '/assets/food/biryani_dum.jpg' },
      { name: 'Fried Piece Biryani (Bone)', priceInr: 270, isVeg: false, description: 'Aromatic biryani rice crowned with crisp spiced fried chicken pieces.', imageUrl: '/assets/food/biryani_raita.jpg' },
      { name: 'Spl Chicken Biryani', priceInr: 290, isVeg: false, description: 'Boneless spiced chicken masala layered with fragrant basmati rice.', imageUrl: '/assets/food/biryani_reshmi.jpg' },
      { name: 'Lollipop Biryani', priceInr: 290, isVeg: false, description: 'Crispy tossed chicken lollipops served over spiced dum biryani rice.', imageUrl: '/assets/food/biryani_drumstick.jpg' },
      { name: 'Drumstick Biryani', priceInr: 290, isVeg: false, description: 'Juicy marinated chicken drumsticks paired with aromatic biryani rice.', imageUrl: '/assets/food/biryani_mughlai.jpg' },
      { name: 'Chicken Kalmi Biryani', priceInr: 300, isVeg: false, description: 'Richly spiced kalmi chicken tangdi served alongside fragrant dum biryani.', imageUrl: '/assets/food/biryani_kalmi.jpg' },
      { name: 'Fried Piece Biryani BL', priceInr: 300, isVeg: false, description: 'Boneless fried chicken pieces layered over aromatic spiced biryani.', imageUrl: '/assets/food/biryani_boneless.jpg' },
      { name: 'Mughlai Biryani', priceInr: 300, isVeg: false, description: 'Rich creamy Mughlai-style chicken biryani finished with egg and warm spices.', imageUrl: '/assets/food/biryani_mughlai.jpg' },
      { name: 'Ramba Biryani', priceInr: 310, isVeg: false, description: 'Signature house-spiced Ramba chicken served over aromatic basmati rice.', imageUrl: '/assets/food/biryani_reshmi.jpg' },
      { name: 'Mutton Biryani', priceInr: 330, isVeg: false, description: 'Slow-cooked tender mutton cuts layered with fragrant basmati rice and whole spices.', imageUrl: '/assets/food/biryani_mutton.jpg' },
    ],
  },
  {
    name: 'Seafood',
    slug: 'seafood',
    sortOrder: 2,
    items: [
      {
        name: 'Prawns Biryani',
        priceInr: 320,
        isVeg: false,
        isBestseller: true,
        description: 'Coastal spiced prawns tossed in aromatic masala and layered into fragrant basmati biryani.',
        imageUrl: '/assets/food/biryani_prawns.jpg',
      },
      {
        name: 'Fish Biryani',
        priceInr: 320,
        isVeg: false,
        isChefSpecial: true,
        description: 'Delicately spiced boneless fish fillets nestled in fragrant saffron and mint biryani rice.',
        imageUrl: '/assets/food/biryani_fish.jpg',
      },
      {
        name: 'Apollo Fish',
        priceInr: 310,
        isVeg: false,
        isBestseller: true,
        description: 'Crispy boneless fish strips tossed with curry leaves, green chilies, garlic, and signature spice.',
        imageUrl: '/assets/food/fish_chilly.jpg',
      },
      { name: 'Loose Prawns', priceInr: 300, isVeg: false, description: 'Crisp fried prawns tossed in crushed pepper, curry leaves, and garlic.', imageUrl: '/assets/food/prawn_fry.jpg' },
      { name: 'Fish Fry', priceInr: 300, isVeg: false, description: 'Pan-seared Andhra spiced fish marinated with turmeric, chili, and lemon.', imageUrl: '/assets/food/fish_fry_chettinad.jpg' },
      { name: 'Fish Curry', priceInr: 300, isVeg: false, description: 'Traditional coastal Andhra fish simmered in tangy spiced gravy.', imageUrl: '/assets/food/fish_curry_nellore.jpg' },
      { name: 'Fish Manchuria', priceInr: 310, isVeg: false, description: 'Crispy fish tossed in savory Indo-Chinese Manchurian glaze.', imageUrl: '/assets/food/fish_fry_1.jpg' },
      { name: 'Finger Fish', priceInr: 310, isVeg: false, description: 'Golden crisp breaded fish fingers served hot with dipping sauce.', imageUrl: '/assets/food/fish_finger.jpg' },
      { name: 'Crispy Prawn', priceInr: 310, isVeg: false, description: 'Crunchy golden fried prawns seasoned with aromatic coastal spices.', imageUrl: '/assets/food/prawn_crispy.jpg' },
      { name: 'Prawns Fry', priceInr: 310, isVeg: false, description: 'Sautéed Andhra prawns roasted with onions, curry leaves, and black pepper.', imageUrl: '/assets/food/prawn_chinese.jpg' },
      { name: 'Garlic Prawns', priceInr: 320, isVeg: false, description: 'Succulent prawns wok-tossed in fragrant roasted garlic and chili oil.', imageUrl: '/assets/food/prawn_roast.jpg' },
      { name: 'Prawns Curry', priceInr: 320, isVeg: false, description: 'Fresh prawns cooked in rich spiced onion-tomato coastal gravy.', imageUrl: '/assets/food/prawn_curry.jpg' },
      { name: 'Prawns Fried Rice', priceInr: 250, isVeg: false, description: 'Wok-tossed aromatic fried rice with juicy prawns and spring onions.', imageUrl: '/assets/food/biryani_prawns_alt.jpg' },
      { name: 'Fish Fried Rice', priceInr: 250, isVeg: false, description: 'Savory wok-tossed fried rice with tender seasoned fish.', imageUrl: '/assets/food/fish_fried_rice.jpg' },
    ],
  },
  {
    name: 'Non-Veg Starters',
    slug: 'non-veg-starters',
    sortOrder: 3,
    items: [
      {
        name: 'Chicken 65',
        priceInr: 270,
        isVeg: false,
        isBestseller: true,
        description: 'Classic South Indian crispy spiced chicken tempered with curry leaves and green chilies.',
        imageUrl: '/assets/food/chicken_65.jpg',
      },
      {
        name: 'Kodi Mirchi (Must Try)',
        priceInr: 300,
        isVeg: false,
        isChefSpecial: true,
        isBestseller: true,
        description: 'House must-try Andhra green-chili spiced chicken roasted with aromatic herbs.',
        imageUrl: '/assets/food/chicken_pepper.jpg',
      },
      { name: 'Egg Fry', priceInr: 170, isVeg: false, description: 'Roasted boiled eggs tossed with caramelized onions and Andhra spice.', imageUrl: '/assets/food/egg_masala_dry.jpg' },
      { name: 'Pepper Leg Chicken (2 pcs)', priceInr: 240, isVeg: false, description: 'Two tender chicken leg quarters glazed with freshly cracked black pepper.', imageUrl: '/assets/food/chicken_tandoor_leg.jpg' },
      { name: 'Chicken Wings (6 pcs)', priceInr: 250, isVeg: false, description: 'Six crisp glazed chicken wings tossed in house seasoning.', imageUrl: '/assets/food/chicken_wings.jpg' },
      { name: 'Chicken Fry (Bone)', priceInr: 260, isVeg: false, description: 'Traditional bone-in Andhra chicken fry roasted with shallots and spices.', imageUrl: '/assets/food/chicken_65_fry.jpg' },
      { name: 'Chilli Chicken', priceInr: 270, isVeg: false, description: 'Crispy chicken wok-tossed with bell peppers, onions, and chili soy glaze.', imageUrl: '/assets/food/chicken_chilli.jpg' },
      { name: 'Pepper Chicken', priceInr: 270, isVeg: false, description: 'Aromatic dry chicken roast finished with crushed black pepper and curry leaves.', imageUrl: '/assets/food/chicken_chettinad_fry.jpg' },
      { name: 'Salt & Pepper Chicken', priceInr: 270, isVeg: false, description: 'Crisp chicken morsels tossed with sea salt, crushed pepper, and spring onions.', imageUrl: '/assets/food/chicken_roast_bl.jpg' },
      { name: 'Crispy Chicken', priceInr: 270, isVeg: false, description: 'Golden crunchy chicken strips tossed in zesty house sauce.', imageUrl: '/assets/food/chicken_65_dish.jpg' },
      { name: 'Chicken Roast (Bone)', priceInr: 270, isVeg: false, description: 'Slow-roasted bone-in chicken in thick spiced Andhra masala.', imageUrl: '/assets/food/chicken_roast.jpg' },
      { name: 'Chicken Manchurian', priceInr: 280, isVeg: false, description: 'Tender chicken fritters tossed in savory ginger-garlic soy sauce.', imageUrl: '/assets/food/chicken_chilli.jpg' },
      { name: 'Ginger Chicken', priceInr: 280, isVeg: false, description: 'Fragrant wok-tossed chicken infused with julienned fresh ginger.', imageUrl: '/assets/food/chicken_ginger.jpg' },
      { name: 'Lemon Chicken', priceInr: 280, isVeg: false, description: 'Crisp chicken glazed in tangy fresh lemon-pepper reduction.', imageUrl: '/assets/food/chicken_lemon.jpg' },
      { name: 'Dragon Chicken', priceInr: 280, isVeg: false, description: 'Fiery red chili-cashew tossed chicken strips with crisp peppers.', imageUrl: '/assets/food/chicken_65_spicy.jpg' },
      { name: 'Chicken Majestic', priceInr: 280, isVeg: false, description: 'Creamy spiced Andhra strip chicken tempered with yogurt, curry leaves, and chili.', imageUrl: '/assets/food/chicken_65_dish.jpg' },
      { name: 'Chicken Roast BL', priceInr: 280, isVeg: false, description: 'Boneless slow-roasted chicken coated in rich Andhra masala.', imageUrl: '/assets/food/chicken_roast_bl.jpg' },
      { name: 'Schezwan Chicken Dry', priceInr: 290, isVeg: false, description: 'Bold Schezwan chili-garlic tossed boneless chicken dry starter.', imageUrl: '/assets/food/chicken_chilli.jpg' },
      { name: 'Garlic Chicken', priceInr: 290, isVeg: false, description: 'Savory boneless chicken sautéed in golden roasted garlic sauce.', imageUrl: '/assets/food/chicken_garlic.jpg' },
      { name: 'Chicken Lollipops (6 pcs)', priceInr: 290, isVeg: false, description: 'Six crisp fried chicken drumettes served with house dipping sauce.', imageUrl: '/assets/food/chicken_lollipop.jpg' },
      { name: 'Chicken Drumstick', priceInr: 290, isVeg: false, description: 'Spiced succulent chicken drumsticks roasted to golden perfection.', imageUrl: '/assets/food/chicken_tangdi.jpg' },
      { name: 'Chicken Vepudu', priceInr: 290, isVeg: false, description: 'Authentic spicy Andhra dry chicken vepudu with curry leaves.', imageUrl: '/assets/food/chicken_chettinad_fry.jpg' },
      { name: 'Guntur Chicken', priceInr: 290, isVeg: false, description: 'Fiery Guntur red chili tossed chicken starter for spice enthusiasts.', imageUrl: '/assets/food/chicken_65_spicy.jpg' },
      { name: 'Mexican Chicken', priceInr: 300, isVeg: false, description: 'Zesty herb-spiced crispy chicken starter with tangy glaze.', imageUrl: '/assets/food/chicken_tikka.jpg' },
      { name: 'Chicken 555', priceInr: 300, isVeg: false, description: 'Signature spiced chicken strips tossed with cashews, curry leaves, and garlic.', imageUrl: '/assets/food/chicken_pepper.jpg' },
      { name: 'White Chicken', priceInr: 300, isVeg: false, description: 'Creamy pepper-cashew tossed boneless chicken starter.', imageUrl: '/assets/food/chicken_garlic.jpg' },
    ],
  },
  {
    name: 'Veg Starters',
    slug: 'veg-starters',
    sortOrder: 4,
    items: [
      { name: 'Veg Manchuria', priceInr: 180, isVeg: true, isBestseller: true, description: 'Crisp vegetable dumplings tossed in savory garlic-soy Manchurian sauce.', imageUrl: '/assets/food/veg_manchuria.jpg' },
      { name: 'Crispy Veg', priceInr: 180, isVeg: true, description: 'Crunchy golden seasonal vegetables tossed in sweet-spicy seasoning.', imageUrl: '/assets/food/gobi_delicious.jpg' },
      { name: 'Gobi Manchurian', priceInr: 180, isVeg: true, description: 'Crispy cauliflower florets glazed in classic Indo-Chinese Manchurian sauce.', imageUrl: '/assets/food/gobi_manchurian.jpg' },
      { name: 'Chilli Gobi', priceInr: 180, isVeg: true, description: 'Wok-tossed cauliflower with crisp capsicum, onions, and green chili.', imageUrl: '/assets/food/gobi_chilli.jpg' },
      { name: 'Gobi 65', priceInr: 180, isVeg: true, description: 'South Indian spiced cauliflower fritters tempered with curry leaves.', imageUrl: '/assets/food/gobi_crispy.jpg' },
      { name: 'Schezwan Gobi', priceInr: 190, isVeg: true, description: 'Cauliflower florets tossed in bold fiery Schezwan sauce.', imageUrl: '/assets/food/gobi_dry.jpg' },
      { name: 'Crispy Corn', priceInr: 210, isVeg: true, isBestseller: true, description: 'Golden fried sweet corn kernels tossed with pepper, chilies, and spring onion.', imageUrl: '/assets/food/babycorn_crispy.jpg' },
      { name: 'Salt & Pepper Mushroom', priceInr: 210, isVeg: true, description: 'Crisp mushrooms sautéed with crushed black pepper and sea salt.', imageUrl: '/assets/food/mushroom_manchurian.jpg' },
      { name: 'Paneer Manchurian', priceInr: 220, isVeg: true, description: 'Soft cottage cheese cubes tossed in tangy ginger-garlic Manchurian glaze.', imageUrl: '/assets/food/paneer_manchurian.jpg' },
      { name: 'Dragon Mushroom', priceInr: 220, isVeg: true, description: 'Crispy mushrooms tossed in smoky red chili-cashew dragon sauce.', imageUrl: '/assets/food/mushroom_garlic.jpg' },
      { name: 'Schezwan Mushroom', priceInr: 220, isVeg: true, description: 'Button mushrooms wok-tossed in spicy Schezwan chili paste.', imageUrl: '/assets/food/mushroom_manchurian.jpg' },
      { name: 'Golden Fry Baby Corn', priceInr: 230, isVeg: true, description: 'Crunchy golden batter-fried baby corn served crisp and hot.', imageUrl: '/assets/food/babycorn_golden.jpg' },
      { name: 'Chilli Baby Corn', priceInr: 230, isVeg: true, description: 'Tender baby corn wok-tossed with bell peppers and chili garlic.', imageUrl: '/assets/food/babycorn_chilli.jpg' },
      { name: 'Baby Corn Manchurian', priceInr: 230, isVeg: true, description: 'Crisp baby corn glazed in rich Manchurian soy-garlic sauce.', imageUrl: '/assets/food/babycorn_manchurian.jpg' },
      { name: 'Baby Corn Majestic', priceInr: 230, isVeg: true, description: 'Creamy curry-leaf spiced baby corn tossed in authentic Andhra style.', imageUrl: '/assets/food/babycorn_golden.jpg' },
      { name: 'Paneer 65', priceInr: 230, isVeg: true, description: 'Crispy spiced cottage cheese cubes tempered with curry leaves.', imageUrl: '/assets/food/paneer_65.jpg' },
      { name: 'Chilli Paneer', priceInr: 230, isVeg: true, description: 'Paneer cubes wok-tossed with peppers, onions, and chili soy glaze.', imageUrl: '/assets/food/paneer_chilli.jpg' },
      { name: 'Salt & Pepper Paneer', priceInr: 230, isVeg: true, description: 'Cottage cheese tossed in cracked black pepper, garlic, and herbs.', imageUrl: '/assets/food/paneer_crispy.jpg' },
      { name: 'Paneer 2000', priceInr: 240, isVeg: true, isChefSpecial: true, description: 'Chef-crafted house special spiced paneer starter with rich glaze.', imageUrl: '/assets/food/paneer_mumbai.jpg' },
      { name: 'Dragon Paneer', priceInr: 240, isVeg: true, description: 'Fiery chili-cashew glazed paneer starter with crisp vegetables.', imageUrl: '/assets/food/paneer_chilly_2.jpg' },
    ],
  },
  {
    name: 'Veg Biryani',
    slug: 'veg-biryani',
    sortOrder: 5,
    items: [
      { name: 'Veg Biryani', priceInr: 180, isVeg: true, description: 'Fragrant basmati rice slow-cooked with seasonal vegetables, mint, and whole spices.', imageUrl: '/assets/food/biryani_hyd_veg.jpg' },
      { name: 'Mushroom Biryani', priceInr: 210, isVeg: true, description: 'Aromatic dum biryani layered with spiced button mushrooms and herbs.', imageUrl: '/assets/food/biryani_mushroom.jpg' },
      { name: 'Paneer Biryani', priceInr: 230, isVeg: true, isBestseller: true, description: 'Soft marinated paneer cubes folded into saffron-scented basmati biryani.', imageUrl: '/assets/food/biryani_veg_alt.jpg' },
      { name: 'Mixed Veg Biryani', priceInr: 240, isVeg: true, description: 'Hearty assortment of garden vegetables, paneer, and cashews in dum rice.', imageUrl: '/assets/food/biryani_awadhi_veg.jpg' },
    ],
  },
  {
    name: 'Chicken Dishes & Non-Veg Curries',
    slug: 'non-veg-curries',
    sortOrder: 6,
    items: [
      { name: 'Chicken Butter Masala', priceInr: 290, isVeg: false, isBestseller: true, description: 'Tandoori-style tender chicken simmered in velvety tomato-butter cashew gravy.', imageUrl: '/assets/food/curry_butter_chicken.jpg' },
      { name: 'Guntur Chicken Curry', priceInr: 280, isVeg: false, isChefSpecial: true, description: 'Authentic fiery Guntur chili spiced Andhra chicken curry.', imageUrl: '/assets/food/curry_chicken_chettinad.jpg' },
      { name: 'Egg Masala', priceInr: 160, isVeg: false, description: 'Boiled eggs simmered in spiced onion-tomato masala gravy.', imageUrl: '/assets/food/curry_egg_kolkata.jpg' },
      { name: 'Egg Kheema Curry', priceInr: 160, isVeg: false, description: 'Grated spiced egg masala cooked with aromatics and herbs.', imageUrl: '/assets/food/curry_egg_std.jpg' },
      { name: 'Wings Curry', priceInr: 260, isVeg: false, description: 'Juicy chicken wings simmered in rich house curry.', imageUrl: '/assets/food/curry_chicken_std.jpg' },
      { name: 'Chicken Kolhapuri', priceInr: 270, isVeg: false, description: 'Spicy roasted coconut and sesame-kissed Kolhapuri chicken curry.', imageUrl: '/assets/food/curry_chicken_bhuna.jpg' },
      { name: 'Punjabi Chicken', priceInr: 280, isVeg: false, description: 'Hearty North Indian style chicken gravy with whole garam masala.', imageUrl: '/assets/food/curry_chicken_makhani.jpg' },
      { name: 'Chicken Kadai', priceInr: 280, isVeg: false, description: 'Tender chicken sautéed with crushed coriander, capsicum, and tomatoes.', imageUrl: '/assets/food/curry_chicken_kadai.jpg' },
      { name: 'Hyderabadi Chicken', priceInr: 280, isVeg: false, description: 'Aromatic Hyderabadi masala gravy with cashews, yogurt, and mint.', imageUrl: '/assets/food/curry_chicken_mussallam.jpg' },
      { name: 'Chettinad Chicken', priceInr: 290, isVeg: false, description: 'Peppery South Indian Chettinad curry with star anise and curry leaves.', imageUrl: '/assets/food/curry_chicken_chettinad.jpg' },
      { name: 'Patiala Chicken Curry', priceInr: 290, isVeg: false, description: 'Rich creamy North Indian Patiala-style chicken curry.', imageUrl: '/assets/food/curry_butter_masala.jpg' },
      { name: 'Ramba Chicken', priceInr: 300, isVeg: false, description: 'Signature house special spiced chicken gravy.', imageUrl: '/assets/food/curry_butter_chicken_2.jpg' },
      { name: 'Mughlai Chicken Curry', priceInr: 300, isVeg: false, description: 'Royal almond-cashew enriched Mughlai chicken gravy.', imageUrl: '/assets/food/curry_chicken_mussallam.jpg' },
      { name: 'Chicken Tikka Masala', priceInr: 300, isVeg: false, description: 'Char-grilled chicken tikka folded into spiced tomato cream gravy.', imageUrl: '/assets/food/curry_chicken_tikka.jpg' },
      { name: 'Chicken Methi Chaman', priceInr: 300, isVeg: false, description: 'Succulent chicken cooked with fresh fenugreek leaves and rich gravy.', imageUrl: '/assets/food/curry_butter_chicken_2.jpg' },
    ],
  },
  {
    name: 'Veg Curries',
    slug: 'veg-curries',
    sortOrder: 7,
    items: [
      { name: 'Paneer Butter Masala', priceInr: 270, isVeg: true, isBestseller: true, description: 'Soft cottage cheese simmered in creamy buttered tomato-cashew gravy.', imageUrl: '/assets/food/curry_malai_paneer.jpg' },
      { name: 'Kaju Curry', priceInr: 290, isVeg: true, isBestseller: true, description: 'Roasted whole cashews simmered in rich golden spiced gravy.', imageUrl: '/assets/food/curry_shahi_paneer.jpg' },
      { name: 'Dall Tadka', priceInr: 160, isVeg: true, description: 'Yellow lentils tempered with cumin, garlic, and ghee.', imageUrl: '/assets/food/curry_dal_tadka.jpg' },
      { name: 'Plain Palak', priceInr: 160, isVeg: true, description: 'Fresh pureed spinach tempered with garlic and gentle spices.', imageUrl: '/assets/food/curry_palak_paneer_2.jpg' },
      { name: 'Dum Aloo', priceInr: 180, isVeg: true, description: 'Baby potatoes slow-simmered in aromatic spiced yogurt-tomato gravy.', imageUrl: '/assets/food/curry_aloo_gobi.jpg' },
      { name: 'Gobi Curry', priceInr: 180, isVeg: true, description: 'Cauliflower florets cooked in homestyle onion-tomato masala.', imageUrl: '/assets/food/curry_gobi.jpg' },
      { name: 'Green Peas Masala', priceInr: 200, isVeg: true, description: 'Sweet green peas simmered in creamy spiced onion gravy.', imageUrl: '/assets/food/curry_matar_paneer.jpg' },
      { name: 'Guntur Veg Curry', priceInr: 230, isVeg: true, description: 'Mixed vegetables cooked in bold Andhra Guntur chili gravy.', imageUrl: '/assets/food/curry_veg_kolhapuri.jpg' },
      { name: 'Aloo Gobi Masala', priceInr: 230, isVeg: true, description: 'Classic spiced cauliflower and potato curry finished with coriander.', imageUrl: '/assets/food/curry_aloo_gobi_matar.jpg' },
      { name: 'Baby Corn Masala', priceInr: 230, isVeg: true, description: 'Tender baby corn simmered in rich spiced tomato masala.', imageUrl: '/assets/food/curry_paneer_6000.jpg' },
      { name: 'Kadai Veg', priceInr: 230, isVeg: true, description: 'Garden vegetables tossed with roasted coriander seeds and bell peppers.', imageUrl: '/assets/food/curry_kadai_paneer_green.jpg' },
      { name: 'Palak Paneer', priceInr: 240, isVeg: true, description: 'Cottage cheese cubes nestled in velvety garlic-tempered spinach.', imageUrl: '/assets/food/curry_palak_paneer.jpg' },
      { name: 'Mushroom Curry', priceInr: 240, isVeg: true, description: 'Fresh button mushrooms cooked in rich spiced onion-tomato gravy.', imageUrl: '/assets/food/curry_paneer_6000.jpg' },
      { name: 'Veg Kolhapuri', priceInr: 250, isVeg: true, description: 'Fiery roasted spice & coconut Kolhapuri mixed vegetable curry.', imageUrl: '/assets/food/curry_veg_kolhapuri.jpg' },
      { name: 'Kadai Paneer', priceInr: 260, isVeg: true, description: 'Paneer cubes sautéed with capsicum and freshly pounded kadai masala.', imageUrl: '/assets/food/curry_kadai_paneer.jpg' },
      { name: 'Paneer Tikka Masala', priceInr: 280, isVeg: true, description: 'Charred paneer tikka simmered in rich spiced tomato gravy.', imageUrl: '/assets/food/curry_paneer_tikka.jpg' },
      { name: 'Methi Chaman', priceInr: 280, isVeg: true, description: 'Aromatic fenugreek and spinach gravy with soft cottage cheese.', imageUrl: '/assets/food/curry_methi_paneer.jpg' },
      { name: 'Shahi Paneer', priceInr: 290, isVeg: true, description: 'Royal creamy cashew-saffron gravy with delicate paneer cubes.', imageUrl: '/assets/food/curry_shahi_paneer.jpg' },
      { name: 'Tomato Kaju Curry', priceInr: 290, isVeg: true, description: 'Tangy rich tomato gravy studded with roasted cashews.', imageUrl: '/assets/food/curry_achari_paneer.jpg' },
      { name: 'Kaju Paneer Curry', priceInr: 290, isVeg: true, description: 'Indulgent blend of roasted cashews and soft paneer in silky gravy.', imageUrl: '/assets/food/curry_malai_paneer.jpg' },
    ],
  },
  {
    name: 'Fried Rice',
    slug: 'fried-rice',
    sortOrder: 8,
    items: [
      { name: 'Curd Rice', priceInr: 80, isVeg: true, description: 'Cooling South Indian yogurt rice tempered with mustard, curry leaves, and ginger.', imageUrl: '/assets/food/rice_curd.jpg' },
      { name: 'Veg Fried Rice', priceInr: 170, isVeg: true, description: 'Classic wok-tossed rice with crisp garden vegetables.', imageUrl: '/assets/food/rice_fried_veg.jpg' },
      { name: 'Schezwan Fried Rice', priceInr: 190, isVeg: true, description: 'Spicy Schezwan chili-garlic tossed vegetable fried rice.', imageUrl: '/assets/food/rice_fried_schezwan.jpg' },
      { name: 'Egg Fried Rice', priceInr: 190, isVeg: false, description: 'Fluffy wok-tossed rice with scrambled egg and spring onions.', imageUrl: '/assets/food/rice_fried_egg.jpg' },
      { name: 'Shanghai Fried Rice', priceInr: 200, isVeg: true, description: 'Savory soy-sesame tossed rice with crisp veggies.', imageUrl: '/assets/food/rice_fried_base.jpg' },
      { name: 'Corn Fried Rice', priceInr: 200, isVeg: true, description: 'Aromatic fried rice studded with golden sweet corn.', imageUrl: '/assets/food/rice_fried_golden.jpg' },
      { name: 'Gobi Fried Rice', priceInr: 200, isVeg: true, description: 'Wok-tossed rice with crispy spiced cauliflower florets.', imageUrl: '/assets/food/rice_fried_hunan.jpg' },
      { name: 'Chicken Fried Rice', priceInr: 200, isVeg: false, isBestseller: true, description: 'Wok-seared basmati rice with tender diced chicken and spring onions.', imageUrl: '/assets/food/rice_fried_chicken.jpg' },
      { name: 'Mushroom Fried Rice', priceInr: 210, isVeg: true, description: 'Savory fried rice tossed with sautéed button mushrooms.', imageUrl: '/assets/food/rice_fried_chahan.jpg' },
      { name: 'Singapore Fried Rice', priceInr: 210, isVeg: true, description: 'Fragrant spiced yellow Singapore-style vegetable fried rice.', imageUrl: '/assets/food/rice_fried_golden.jpg' },
      { name: 'Schezwan Chicken Fried Rice', priceInr: 220, isVeg: false, description: 'Fiery Schezwan sauce tossed chicken fried rice.', imageUrl: '/assets/food/rice_fried_chicken_2.jpg' },
      { name: 'Thai Fried Rice', priceInr: 230, isVeg: true, description: 'Aromatic Thai-herb infused vegetable fried rice.', imageUrl: '/assets/food/rice_fried_veg.jpg' },
      { name: 'Mixed Veg Fried Rice', priceInr: 230, isVeg: true, description: 'Hearty medley of paneer, mushroom, and garden vegetables in fried rice.', imageUrl: '/assets/food/rice_fried_base.jpg' },
      { name: 'Paneer Fried Rice', priceInr: 230, isVeg: true, description: 'Wok-tossed fried rice with golden seared paneer cubes.', imageUrl: '/assets/food/rice_fried_hunan.jpg' },
      { name: 'Shanghai Chicken Fried Rice', priceInr: 230, isVeg: false, description: 'Savory Shanghai-style chicken fried rice.', imageUrl: '/assets/food/rice_fried_chicken_egg.jpg' },
      { name: 'Singapore Fried Rice (Chicken)', priceInr: 230, isVeg: false, description: 'Aromatic curry-spiced Singapore chicken fried rice.', imageUrl: '/assets/food/rice_fried_chicken_2.jpg' },
      { name: 'GG Spl. Veg Fried Rice', priceInr: 240, isVeg: true, isChefSpecial: true, description: 'Guma Gumalu house special vegetable fried rice.', imageUrl: '/assets/food/rice_fried_schezwan.jpg' },
      { name: 'Kaju Fried Rice', priceInr: 250, isVeg: true, description: 'Fragrant ghee-roasted cashew fried rice.', imageUrl: '/assets/food/rice_fried_golden.jpg' },
      { name: 'Thai Fried Rice (Chicken)', priceInr: 250, isVeg: false, description: 'Aromatic Thai-seasoned chicken fried rice.', imageUrl: '/assets/food/rice_fried_chicken.jpg' },
      { name: 'GG Spl. Chicken Fried Rice', priceInr: 250, isVeg: false, isChefSpecial: true, description: 'Guma Gumalu house special loaded chicken fried rice.', imageUrl: '/assets/food/rice_fried_chicken_egg.jpg' },
    ],
  },
  {
    name: 'Noodles',
    slug: 'noodles',
    sortOrder: 9,
    items: [
      { name: 'Veg Noodles', priceInr: 180, isVeg: true, description: 'Classic street-style wok-tossed vegetable hakka noodles.', imageUrl: '/assets/food/noodles_hakka_1.jpg' },
      { name: 'Pan Fry Noodles', priceInr: 190, isVeg: true, description: 'Crisp pan-seared noodles topped with savory vegetable glaze.', imageUrl: '/assets/food/noodles_hakka_veg.jpg' },
      { name: 'Crispy Fried Noodles', priceInr: 200, isVeg: true, description: 'Crunchy golden noodles tossed with tangy sauce.', imageUrl: '/assets/food/noodles_hakka_2.jpg' },
      { name: 'Egg Noodles', priceInr: 200, isVeg: false, description: 'Wok-tossed noodles with scrambled egg and crisp cabbage.', imageUrl: '/assets/food/noodles_egg.jpg' },
      { name: 'Chinese Chopsy', priceInr: 210, isVeg: true, description: 'Crispy noodles served under savory vegetable garlic sauce.', imageUrl: '/assets/food/noodles_chopsy_1.jpg' },
      { name: 'American Chopsy', priceInr: 210, isVeg: true, description: 'Sweet and tangy glazed vegetables over crispy noodles.', imageUrl: '/assets/food/noodles_chopsy_2.jpg' },
      { name: 'Schezwan Noodles', priceInr: 210, isVeg: true, description: 'Spicy red chili-garlic Schezwan tossed veg noodles.', imageUrl: '/assets/food/noodles_schezwan.jpg' },
      { name: 'Gobi Noodles', priceInr: 210, isVeg: true, description: 'Wok-tossed noodles mixed with crispy cauliflower bites.', imageUrl: '/assets/food/noodles_hakka_veg.jpg' },
      { name: 'Chicken Noodles', priceInr: 210, isVeg: false, isBestseller: true, description: 'Savory wok-tossed hakka noodles with tender chicken strips.', imageUrl: '/assets/food/noodles_chicken_1.jpg' },
      { name: 'Singapore Noodles', priceInr: 220, isVeg: true, description: 'Fragrant curry-spiced thin noodles with crisp vegetables.', imageUrl: '/assets/food/noodles_hakka_2.jpg' },
      { name: 'Pan Fry Chicken Noodles', priceInr: 220, isVeg: false, description: 'Pan-seared noodles topped with savory chicken and vegetable sauce.', imageUrl: '/assets/food/noodles_chicken_chow.jpg' },
      { name: 'American Chicken Chopsy', priceInr: 230, isVeg: false, description: 'Crispy noodles topped with sweet-tangy chicken glaze and egg.', imageUrl: '/assets/food/noodles_chopsy_3.jpg' },
      { name: 'Schezwan Chicken Noodles', priceInr: 230, isVeg: false, description: 'Fiery Schezwan chili tossed chicken hakka noodles.', imageUrl: '/assets/food/noodles_chicken_chow_2.jpg' },
      { name: 'Mixed Veg Noodles', priceInr: 240, isVeg: true, description: 'Loaded noodles with paneer, baby corn, mushroom, and greens.', imageUrl: '/assets/food/noodles_hakka_1.jpg' },
      { name: 'Mixed Non-Veg Noodles', priceInr: 270, isVeg: false, description: 'Hearty combination of chicken, egg, and prawns tossed with noodles.', imageUrl: '/assets/food/noodles_chicken_chow_2.jpg' },
    ],
  },
  {
    name: 'Spring Rolls & Platters',
    slug: 'spring-rolls-platters',
    sortOrder: 10,
    items: [
      { name: 'Spring Rolls (Veg)', priceInr: 160, isVeg: true, description: 'Crispy golden pastry rolls filled with spiced julienned vegetables.', imageUrl: '/assets/food/roll_spring_veg.jpg' },
      { name: 'Shanghai Spring Rolls (Veg)', priceInr: 170, isVeg: true, description: 'Crunchy Shanghai-style spiced vegetable rolls.', imageUrl: '/assets/food/roll_spring_home.jpg' },
      { name: 'Spring Rolls (Chicken)', priceInr: 200, isVeg: false, description: 'Crisp fried rolls stuffed with seasoned shredded chicken.', imageUrl: '/assets/food/roll_spring_chicken.jpg' },
      { name: 'Shanghai Spring Rolls (Chicken)', priceInr: 210, isVeg: false, description: 'Crispy Shanghai-style chicken rolls served with dip.', imageUrl: '/assets/food/roll_spring_shanghai.jpg' },
      { name: 'Veg Platter', priceInr: 650, isVeg: true, description: 'Generous sharing platter of assorted grilled and crispy veg starters.', imageUrl: '/assets/food/platter_veg.jpg' },
      { name: 'Chinese Chicken Platter', priceInr: 800, isVeg: false, description: 'Grand sharing platter of signature Indo-Chinese chicken starters.', imageUrl: '/assets/food/platter_chicken_mix.jpg' },
      { name: 'Tandoori Platter', priceInr: 900, isVeg: false, isChefSpecial: true, description: 'Assorted charcoal-grilled tandoori kebabs and specialties for family sharing.', imageUrl: '/assets/food/platter_tandoori.jpg' },
    ],
  },
  {
    name: 'Momos',
    slug: 'momos',
    sortOrder: 11,
    items: [
      { name: 'Veg Momos (Steamed)', priceInr: 100, isVeg: true, isBestseller: true, description: 'Soft steamed dumplings stuffed with fresh spiced minced vegetables, served with spicy red chutney.', imageUrl: '/assets/food/momo_veg_steamed.jpg' },
      { name: 'Veg Momos (Fried)', priceInr: 110, isVeg: true, description: 'Crispy golden fried vegetable momos served hot with tangy red chili chutney.', imageUrl: '/assets/food/momo_veg_fried.jpg' },
      { name: 'Paneer Momos (Steamed)', priceInr: 110, isVeg: true, description: 'Delicate steamed dumplings filled with seasoned grated paneer and herbs, served with red chutney.', imageUrl: '/assets/food/momo_paneer_steamed.jpg' },
      { name: 'Paneer Momos (Fried)', priceInr: 120, isVeg: true, description: 'Crisp golden fried momos packed with spiced paneer filling, served with dipping sauce.', imageUrl: '/assets/food/momo_paneer_fried.jpg' },
      { name: 'Chicken Momos (Steamed)', priceInr: 120, isVeg: false, isBestseller: true, description: 'Juicy steamed dumplings stuffed with minced chicken, garlic, and aromatic spices, served with red chutney.', imageUrl: '/assets/food/momo_chicken_steamed.jpg' },
      { name: 'Chicken Momos (Fried)', priceInr: 130, isVeg: false, description: 'Crispy golden fried chicken momos served piping hot with spicy chili chutney.', imageUrl: '/assets/food/momo_chicken_fried.jpg' },
    ],
  },
  {
    name: 'Breads',
    slug: 'breads',
    sortOrder: 12,
    items: [
      { name: 'Roti', priceInr: 35, isVeg: true, description: 'Traditional whole-wheat tandoor-baked flatbread.', imageUrl: '/assets/food/bread_roti.jpg' },
      { name: 'Rumali Roti', priceInr: 35, isVeg: true, description: 'Paper-thin folded handkerchief flatbread.', imageUrl: '/assets/food/bread_rumali.jpg' },
      { name: 'Butter Roti', priceInr: 45, isVeg: true, description: 'Warm tandoori roti brushed with melted butter.', imageUrl: '/assets/food/bread_butter_roti.jpg' },
      { name: 'Plain Nan', priceInr: 45, isVeg: true, description: 'Soft leavened clay-oven tandoori flatbread.', imageUrl: '/assets/food/bread_plain_naan.jpg' },
      { name: 'Plain Kulcha', priceInr: 45, isVeg: true, description: 'Fluffy baked flatbread with soft crumb.', imageUrl: '/assets/food/bread_kulcha.jpg' },
      { name: 'Butter Nan', priceInr: 55, isVeg: true, isBestseller: true, description: 'Pillowy tandoori naan glazed generously with butter.', imageUrl: '/assets/food/bread_butter_naan.jpg' },
      { name: 'Butter Kulcha', priceInr: 60, isVeg: true, description: 'Soft layered kulcha finished with melted butter.', imageUrl: '/assets/food/bread_butter_naan_2.jpg' },
      { name: 'Masala Kulcha', priceInr: 60, isVeg: true, description: 'Spiced herb and onion seasoned tandoori kulcha.', imageUrl: '/assets/food/bread_paneer_kulcha.jpg' },
      { name: 'Garlic Nan', priceInr: 65, isVeg: true, isBestseller: true, description: 'Blistered tandoori naan topped with roasted minced garlic and coriander.', imageUrl: '/assets/food/bread_garlic_naan.jpg' },
      { name: 'Stuffed Kulcha', priceInr: 70, isVeg: true, description: 'Warm kulcha stuffed with spiced potato and paneer filling.', imageUrl: '/assets/food/bread_aloo_kulcha.jpg' },
    ],
  },
  {
    name: 'Soups',
    slug: 'soups',
    sortOrder: 13,
    items: [
      { name: 'Mushroom Soup', priceInr: 100, isVeg: true, description: 'Warm savory broth simmered with fresh sliced mushrooms.', imageUrl: '/assets/food/soup_mushroom.jpg' },
      { name: 'Veg Mancho', priceInr: 100, isVeg: true, description: 'Spiced garlic-soy vegetable soup topped with crispy noodles.', imageUrl: '/assets/food/soup_veg_manchow.jpg' },
      { name: 'Lemon Coriander (Veg)', priceInr: 100, isVeg: true, description: 'Light refreshing vegetable broth bright with lemon and fresh coriander.', imageUrl: '/assets/food/soup_veg_manchow_2.jpg' },
      { name: 'Talmin Soup (Veg)', priceInr: 100, isVeg: true, description: 'Comforting noodle and vegetable clear soup.', imageUrl: '/assets/food/soup_veg_manchow.jpg' },
      { name: 'Lungpung Soup (Veg)', priceInr: 100, isVeg: true, description: 'Velvety thick Indo-Chinese vegetable soup.', imageUrl: '/assets/food/soup_veg_manchow_2.jpg' },
      { name: 'Clear Soup (Veg)', priceInr: 100, isVeg: true, description: 'Delicate peppery clear vegetable broth.', imageUrl: '/assets/food/soup_corn.jpg' },
      { name: 'Sweet Corn (Veg)', priceInr: 100, isVeg: true, description: 'Classic golden sweet corn soup with crisp vegetables.', imageUrl: '/assets/food/soup_corn.jpg' },
      { name: 'Spinach Soup', priceInr: 100, isVeg: true, description: 'Wholesome green spinach soup gently spiced with garlic.', imageUrl: '/assets/food/soup_mushroom.jpg' },
      { name: 'Mushroom Cream Up Soup', priceInr: 110, isVeg: true, description: 'Rich creamy mushroom soup finished with cracked black pepper.', imageUrl: '/assets/food/soup_mushroom_cream.jpg' },
      { name: 'Chicken Mancho', priceInr: 120, isVeg: false, isBestseller: true, description: 'Hearty spiced chicken soup served with crunchy fried noodles.', imageUrl: '/assets/food/soup_chicken_manchow.jpg' },
      { name: 'Lemon Coriander (Chicken)', priceInr: 120, isVeg: false, description: 'Aromatic chicken broth infused with fresh lime and coriander.', imageUrl: '/assets/food/soup_chicken.jpg' },
      { name: 'Hot and Sour (Chicken)', priceInr: 120, isVeg: false, description: 'Zesty peppery hot and sour shredded chicken soup.', imageUrl: '/assets/food/soup_manchow_std.jpg' },
      { name: 'Talmin Soup (Chicken)', priceInr: 120, isVeg: false, description: 'Comforting chicken and soft noodle broth.', imageUrl: '/assets/food/soup_chicken_noodle.jpg' },
      { name: 'Lungpung Soup (Chicken)', priceInr: 120, isVeg: false, description: 'Silky rich chicken Lungpung soup.', imageUrl: '/assets/food/soup_manchow_ind.jpg' },
      { name: 'Clear Soup (Chicken)', priceInr: 120, isVeg: false, description: 'Light wholesome chicken broth with herbs.', imageUrl: '/assets/food/soup_chicken.jpg' },
      { name: 'Chicken Spinach', priceInr: 120, isVeg: false, description: 'Nutritious chicken and tender spinach broth.', imageUrl: '/assets/food/soup_manchow_std.jpg' },
      { name: 'Sweet Corn (Chicken)', priceInr: 120, isVeg: false, description: 'Velvety sweet corn soup with shredded chicken.', imageUrl: '/assets/food/soup_chicken_noodle.jpg' },
      { name: 'Paya Soup (Mutton)', priceInr: 200, isVeg: false, isChefSpecial: true, description: 'Traditional slow-simmered spiced mutton paya bone broth.', imageUrl: '/assets/food/soup_paya.jpg' },
    ],
  },
];

let seededOnce = false;

export async function ensureDatabaseSeeded(): Promise<void> {
  if (seededOnce) return;

  try {
    const settingsCount = await db.select({ value: count() }).from(restaurantSettings);
    if ((settingsCount[0]?.value ?? 0) === 0) {
      await db.insert(restaurantSettings).values({
        restaurantName: 'Guma Gumalu Authentic Restaurant',
        tagline: 'Authentic Flavours. Memorable Moments.',
        address:
          'Narayana Engineering College, Balaram Nagar, Muthukur Road, Harinathpuram, Nellore, Andhra Pradesh – 524003, India.',
        phone: '+91 83280 99329',
        whatsappNumber: '918328099329',
        openTimeIst: '11:30',
        closeTimeIst: '23:00',
        isTemporarilyClosed: false,
        closureNote: '',
        googleRatingText: '4.5',
        googleReviewUrl:
          'https://www.google.com/maps/place/Guma+Gumalu+Authentic+Restaurant/@14.4345737,79.9946279,17z',
        promotionalBanner: '',
        loyaltyMealsRequired: 10,
        birthdayDiscountPercent: 15,
        birthdayValidityDays: 7,
        allowStackedDiscounts: false,
      });
    }

    const adminCount = await db.select({ value: count() }).from(adminUsers);
    if ((adminCount[0]?.value ?? 0) === 0) {
      await db
        .insert(adminUsers)
        .values({
          email: 'bandaruyamini26102006@gmail.com',
          name: 'Restaurant Owner',
          role: 'owner',
        })
        .onConflictDoNothing();
    }

    const catCount = await db.select({ value: count() }).from(menuCategories);
    if ((catCount[0]?.value ?? 0) === 0) {
      for (const cat of VERIFIED_MENU) {
        const [insertedCat] = await db
          .insert(menuCategories)
          .values({
            name: cat.name,
            slug: cat.slug,
            sortOrder: cat.sortOrder,
            isActive: true,
          })
          .onConflictDoNothing()
          .returning();

        if (insertedCat && cat.items.length > 0) {
          await db.insert(menuItems).values(
            cat.items.map((item, idx) => ({
              categoryId: insertedCat.id,
              name: item.name,
              description: item.description ?? '',
              priceInr: item.priceInr,
              isVeg: item.isVeg,
              isBestseller: item.isBestseller ?? false,
              isChefSpecial: item.isChefSpecial ?? false,
              isAvailable: item.isAvailable ?? true,
              isPricePending: item.isPricePending ?? false,
              imageUrl: item.imageUrl ?? '',
              sortOrder: idx + 1,
            }))
          );
        }
      }
    }

    const specialsCount = await db.select({ value: count() }).from(todaysSpecials);
    if ((specialsCount[0]?.value ?? 0) === 0) {
      await db.insert(todaysSpecials).values({
        dishName: 'Ulava Charu Biryani',
        description:
          'Slow-cooked Andhra horsegram ulavacharu reduction folded with fragrant basmati rice, tender spiced chicken, roasted cashews, and crispy curry leaves.',
        regularPriceInr: 320,
        specialPriceInr: 320,
        offerLabel: "Chef's Freshly Prepared Pick",
        imageUrl: IMG.ulavacharu,
        isAvailable: true,
        isPublished: true,
        startsAt: '',
        endsAt: '',
      });
    }

    const galleryCount = await db.select({ value: count() }).from(galleryImages);
    if ((galleryCount[0]?.value ?? 0) === 0) {
      await db.insert(galleryImages).values([
        {
          title: 'Gumagumalu Special Chicken Biryani',
          category: 'Signature Biryanis',
          caption: 'Aromatic spiced dum biryani layered with saffron basmati rice and whole spices.',
          imageUrl: IMG.heroBiryani,
          isGenuinePhoto: false,
          sortOrder: 1,
        },
        {
          title: 'Coastal Prawns Biryani',
          category: 'Signature Biryanis',
          caption: 'Succulent coastal spiced prawns simmered and folded into fragrant biryani rice.',
          imageUrl: IMG.prawnsBiryani,
          isGenuinePhoto: false,
          sortOrder: 2,
        },
        {
          title: 'Andhra Kodi Mirchi & Pepper Chicken',
          category: 'Chicken & Starters',
          caption: 'Sizzling wok-roasted Andhra black pepper chicken tempered with fresh curry leaves.',
          imageUrl: IMG.starterNonVeg,
          isGenuinePhoto: false,
          sortOrder: 3,
        },
        {
          title: 'Nellore Loose Prawns Fry',
          category: 'Seafood Specials',
          caption: 'Crisp golden roasted prawns tossed with onions, curry leaves, and coastal spices.',
          imageUrl: IMG.seafood,
          isGenuinePhoto: false,
          sortOrder: 4,
        },
        {
          title: 'Carved Sandstone Wall & Booth Seating',
          category: 'Restaurant Interior',
          caption: 'Genuine dining hall photograph of Guma Gumalu Authentic Restaurant in Harinathpuram, Nellore.',
          imageUrl: IMG.interiorBooth,
          isGenuinePhoto: true,
          sortOrder: 5,
        },
        {
          title: 'Family Dining Tables & Entrance',
          category: 'Restaurant Interior',
          caption: 'Real dining room view with Guma Gumalu branded table mats near Narayana Engineering College.',
          imageUrl: IMG.interiorDining,
          isGenuinePhoto: true,
          sortOrder: 6,
        },
      ]);
    }

    const rewardsCount = await db.select({ value: count() }).from(rewards);
    if ((rewardsCount[0]?.value ?? 0) === 0) {
      await db.insert(rewards).values([
        {
          title: '11th Meal FREE',
          description: 'Complete 10 verified eligible meals at Guma Gumalu and enjoy your 11th meal complimentary.',
          pointsCost: 10,
          rewardType: 'free_meal',
          isActive: true,
        },
        {
          title: 'Birthday Celebration Treat',
          description: 'Special birthday discount available during your birthday celebration window.',
          pointsCost: 0,
          rewardType: 'birthday_discount',
          isActive: true,
        },
      ]);
    }

    seededOnce = true;
  } catch (error) {
    console.error('Database seed error:', error);
  }
}
