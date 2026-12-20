'use strict';
// name, portion, kcal, protein, carbs, fat, default rupees, photo or icon, diet
const foods = [
  ['Banana almond oats', '1 bowl', 420, 15, 60, 14, 32, 0],
  ['Grilled chicken & rice', '1 plate', 640, 48, 76, 16, 85, 1, 'meat'],
  ['Boiled eggs', '2 large', 156, 13, 1, 11, 14, 2, 'egg'],
  ['Paneer tikka', '150 g', 365, 23, 12, 25, 65, 3],
  ['Dal & rice', '1 bowl', 390, 14, 70, 6, 24, 4],
  ['Chana masala', '1 cup', 280, 12, 40, 8, 22, 5],
  ['Chapati', '1 medium', 110, 3.5, 20, 1.8, 5, 6],
  ['Curd & fruit', '1 bowl', 190, 8, 28, 5, 25, 7],
  ['Roasted peanuts', '30 g', 176, 7, 6, 15, 6, 8],
  ['Soya chunks', '25 g dry', 89, 13.3, 8.4, 0.2, 5, 'Soup'],
  ['Cooked rice', '100 g', 130, 2.7, 28.2, 0.3, 4, 'CookingPot'],
  ['Boiled dal', '100 g', 116, 9, 20, 0.4, 8, 'Soup'],
  ['Plain curd', '100 g', 61, 3.5, 4.7, 3.3, 9, 'Milk'],
  ['Whole milk', '250 ml', 153, 8, 12, 8, 16, 'Milk'],
  ['Banana', '1 medium', 105, 1.3, 27, 0.4, 6, 'Banana'],
  ['Chicken breast', '100 g cooked', 165, 31, 0, 3.6, 44, 'Beef', 'meat'],
  ['Idli', '2 pieces', 120, 4, 24, 1, 14, 'CookingPot'],
  ['Masala dosa', '1 medium', 335, 7, 51, 11, 40, 'Utensils'],
  ['Paneer', '100 g', 265, 18, 2, 21, 42, 'Salad'],
  ['Rolled oats', '40 g dry', 152, 5, 27, 3, 8, 'Wheat'],
  ['Sprouted moong', '100 g', 30, 3, 6, 0.2, 10, 'Salad'],
  ['Roasted chana', '30 g', 114, 6, 18, 2, 5, 'Soup'],
  ['Vegetable poha', '1 bowl', 250, 5, 43, 6.5, 18, 'CookingPot'],
  ['Whole wheat bread', '2 slices', 140, 6, 24, 2, 8, 'Sandwich'],
  ['Egg bhurji', '2 eggs', 210, 13, 4, 15, 20, 'Egg', 'egg'],
  ['Rajma curry', '1 cup', 240, 12, 35, 6, 25, 'Soup'],
  ['Tea with milk', '150 ml', 70, 2, 11, 2, 10, 'Milk'],
];
// Append only. Earlier journal rows use these IDs.
foods.push(
  ...[
    ['Pesarattu', '1 pc · 130 g', 230, 11, 32, 6, 20, 'CookingPot', null],
    ['Upma', '200 g cooked', 240, 6, 40, 6, 16, 'CookingPot', null],
    ['Rava dosa', '1 pc · 150 g', 280, 6, 42, 10, 28, 'CookingPot', null],
    ['Medu vada', '1 pc · 60 g', 168, 5, 19, 8, 12, 'CookingPot', null],
    ['Plain dosa', '1 pc · 90 g', 160, 4, 28, 4, 18, 'CookingPot', null],
    ['Uttapam', '1 pc · 140 g', 225, 6, 37, 6, 24, 'CookingPot', null],
    ['Pongal', '200 g cooked', 270, 8, 45, 7, 25, 'CookingPot', null],
    ['Puri', '1 pc · 35 g', 115, 2, 14, 6, 8, 'CookingPot', null],
    ['Ragi sangati', '180 g cooked', 215, 5, 46, 1, 14, 'CookingPot', null],
    ['Ragi dosa', '1 pc · 110 g', 177, 4, 31, 4, 18, 'CookingPot', null],
    ['Tomato pappu', '160 g cooked', 165, 8, 24, 4, 13, 'Soup', null],
    ['Palakura pappu', '160 g cooked', 175, 9, 25, 4, 16, 'Soup', null],
    ['Gongura pappu', '160 g cooked', 171, 8, 24, 5, 16, 'Soup', null],
    ['Pulihora', '200 g cooked', 320, 6, 54, 9, 22, 'Soup', null],
    ['Curd rice · Perugannam', '220 g cooked', 263, 7, 43, 7, 20, 'Soup', null],
    ['Lemon rice', '200 g cooked', 310, 6, 52, 9, 20, 'Soup', null],
    ['Sambar', '150 g cooked', 98, 4, 15, 2, 10, 'Soup', null],
    ['Rasam · Charu', '150 ml cooked', 42, 1, 7, 1, 7, 'Soup', null],
    ['Avakaya pickle', '10 g prepared', 22, 0.3, 1, 2, 3, 'Soup', null],
    ['Bendakaya fry', '100 g cooked', 120, 3, 12, 7, 14, 'Soup', null],
    ['Gutti vankaya curry', '150 g cooked', 205, 5, 16, 13, 20, 'Soup', null],
    ['Sorakaya kura', '150 g cooked', 85, 2, 10, 4, 12, 'Soup', null],
    ['Vegetable biryani', '250 g cooked', 375, 8, 63, 10, 45, 'Soup', null],
    ['Bagara rice', '200 g cooked', 325, 6, 56, 9, 24, 'Soup', null],
    ['Jonna rotte', '1 pc · 70 g', 156, 5, 32, 1, 12, 'Soup', null],
    ['Peanut chutney', '30 g cooked', 94, 4, 4, 7, 5, 'Soup', null],
    ['Boiled chana', '100 g cooked', 164, 9, 27, 3, 8, 'Soup', null],
    ['Cooked moong', '100 g cooked', 105, 7, 19, 0.4, 9, 'Soup', null],
    ['Boiled rajma', '100 g cooked', 127, 9, 23, 0.5, 11, 'Soup', null],
    ['Tofu', '100 g prepared', 82, 9, 2, 5, 30, 'Soup', null],
    ['Buttermilk · Majjiga', '250 ml prepared', 70, 4, 7, 3, 10, 'Milk', null],
    ['Lassi', '200 ml prepared', 170, 6, 26, 5, 20, 'Milk', null],
    ['Peanut chikki', '1 pc · 25 g', 125, 4, 13, 6, 6, 'Sandwich', null],
    ['Mirchi bajji', '1 pc · 70 g', 170, 4, 18, 9, 10, 'Sandwich', null],
    ['Murukku', '30 g cooked', 151, 3, 18, 8, 8, 'Sandwich', null],
    ['Boiled corn', '100 g cooked', 96, 3, 21, 1.5, 14, 'Sandwich', null],
    ['Cooked brown rice', '100 g cooked', 123, 2.7, 26, 1, 6, 'Wheat', null],
    ['Cooked millet', '100 g cooked', 119, 3.5, 24, 1, 8, 'Wheat', null],
    ['Egg curry', '150 g cooked', 220, 13, 8, 15, 24, 'Egg', 'egg'],
    ['Hyderabadi chicken biryani', '300 g cooked', 535, 26, 65, 19, 100, 'Egg', 'meat'],
    ['Kodi kura · Chicken curry', '150 g cooked', 252, 24, 8, 14, 56, 'Egg', 'meat'],
    ['Chepala pulusu · Fish curry', '150 g cooked', 203, 20, 8, 10, 50, 'Egg', 'meat'],
    ['Omelette', '1 pc · 100 g', 182, 13, 1, 14, 17, 'Egg', 'egg'],
    ['Amaranth', '40 g dry', 142, 5.3, 24.6, 2.2, 4, 'Wheat', null],
    ['Bajra/Sajjalu', '40 g dry', 139, 4.4, 24.7, 2.2, 4, 'Wheat', null],
    ['Barley', '40 g dry', 126, 4.4, 24.5, 0.5, 4, 'Wheat', null],
    ['Jowar/Jonnalu', '40 g dry', 134, 4.0, 27.1, 0.7, 4, 'Wheat', null],
    ['Quinoa', '40 g dry', 131, 5.2, 21.5, 2.2, 4, 'Wheat', null],
    ['Ragi', '40 g dry', 128, 2.9, 26.7, 0.8, 4, 'Wheat', null],
    ['Poha/Atukulu', '40 g dry', 141, 3.0, 30.7, 0.5, 4, 'Wheat', null],
    ['Puffed rice', '40 g dry', 145, 3.0, 31.1, 0.6, 4, 'Wheat', null],
    ['Brown rice', '40 g dry', 141, 3.7, 29.9, 0.5, 4, 'Wheat', null],
    ['White rice', '40 g dry', 143, 3.2, 31.3, 0.2, 4, 'Wheat', null],
    ['Little millet', '40 g dry', 139, 4.1, 26.2, 1.6, 4, 'Wheat', null],
    ['Kodo millet', '40 g dry', 133, 3.6, 26.5, 1.0, 4, 'Wheat', null],
    ['Maida', '40 g dry', 141, 4.1, 29.7, 0.3, 4, 'Wheat', null],
    ['Atta', '40 g dry', 128, 4.2, 25.7, 0.6, 4, 'Wheat', null],
    ['Bulgur', '40 g dry', 137, 4.3, 27.6, 0.6, 4, 'Wheat', null],
    ['Sooji', '40 g dry', 133, 4.6, 27.4, 0.3, 4, 'Wheat', null],
    ['Semiya', '40 g dry', 133, 3.9, 28.2, 0.2, 4, 'Wheat', null],
    ['Chana dal', '30 g dry', 99, 6.5, 14.0, 1.6, 5, 'Soup', null],
    ['Kala chana', '30 g dry', 86, 5.6, 11.9, 1.5, 5, 'Soup', null],
    ['Urad dal/Minapappu', '30 g dry', 97, 6.9, 15.3, 0.5, 5, 'Soup', null],
    ['Cowpea/Alasandalu', '30 g dry', 96, 6.1, 16.4, 0.3, 5, 'Soup', null],
    ['Moong dal/Pesarapappu', '30 g dry', 98, 7.2, 15.8, 0.4, 5, 'Soup', null],
    ['Green gram', '30 g dry', 88, 6.8, 13.8, 0.3, 5, 'Soup', null],
    ['Horse gram/Ulavalu', '30 g dry', 99, 6.5, 17.2, 0.2, 5, 'Soup', null],
    ['Masoor dal', '30 g dry', 97, 7.3, 15.8, 0.2, 5, 'Soup', null],
    ['Moth beans', '30 g dry', 93, 5.9, 15.6, 0.5, 5, 'Soup', null],
    ['Dry peas', '30 g dry', 91, 6.1, 14.7, 0.6, 5, 'Soup', null],
    ['Rajma', '30 g dry', 90, 6.0, 14.6, 0.5, 5, 'Soup', null],
    ['Toor dal/Kandi pappu', '30 g dry', 99, 6.5, 16.6, 0.5, 5, 'Soup', null],
    ['Soybeans', '30 g dry', 113, 11.3, 3.0, 5.8, 5, 'Soup', null],
    ['Cabbage', '100 g raw', 22, 1.4, 3.2, 0.1, 7, 'Carrot', null],
    ['Moringa leaves', '100 g raw', 67, 6.4, 5.6, 1.6, 7, 'Carrot', null],
    ['Methi', '100 g raw', 34, 3.7, 2.2, 0.8, 7, 'Carrot', null],
    ['Gongura', '100 g raw', 36, 1.9, 4.1, 1.1, 7, 'Carrot', null],
    ['Spinach/Palakura', '100 g raw', 24, 2.1, 2.0, 0.6, 7, 'Carrot', null],
    ['Ash gourd', '100 g raw', 17, 0.8, 2.8, 0.1, 7, 'Carrot', null],
    ['Karela', '100 g raw', 21, 1.4, 2.8, 0.2, 7, 'Carrot', null],
    ['Bottle gourd', '100 g raw', 11, 0.5, 1.7, 0.1, 7, 'Carrot', null],
    ['Brinjal/Vankaya', '100 g raw', 25, 1.5, 3.5, 0.3, 7, 'Carrot', null],
    ['Capsicum', '100 g raw', 16, 1.1, 1.8, 0.3, 7, 'Carrot', null],
    ['Cauliflower', '100 g raw', 23, 2.1, 2.0, 0.4, 7, 'Carrot', null],
    ['Cluster beans', '100 g raw', 40, 3.5, 4.9, 0.4, 7, 'Carrot', null],
    ['Cucumber', '100 g raw', 20, 0.7, 3.5, 0.2, 7, 'Carrot', null],
    ['Drumstick', '100 g raw', 29, 2.6, 3.8, 0.1, 7, 'Carrot', null],
    ['Green beans', '100 g raw', 24, 2.5, 2.7, 0.3, 7, 'Carrot', null],
    ['Ivy gourd', '100 g raw', 17, 1.4, 2.0, 0.2, 7, 'Carrot', null],
    ['Okra', '100 g raw', 27, 2.1, 3.6, 0.2, 7, 'Carrot', null],
    ['Peas', '100 g raw', 81, 7.2, 11.9, 0.1, 7, 'Carrot', null],
    ['Plantain', '100 g raw', 80, 1.2, 17.6, 0.2, 7, 'Carrot', null],
    ['Pumpkin', '100 g raw', 23, 0.8, 4.0, 0.2, 7, 'Carrot', null],
    ['Ridge gourd', '100 g raw', 13, 0.9, 1.7, 0.1, 7, 'Carrot', null],
    ['Tomato', '100 g raw', 20, 0.9, 2.7, 0.5, 7, 'Carrot', null],
    ['Beetroot', '100 g raw', 36, 1.9, 6.2, 0.1, 7, 'Carrot', null],
    ['Carrot', '100 g raw', 33, 0.9, 5.5, 0.5, 7, 'Carrot', null],
    ['Potato', '100 g raw', 70, 1.5, 14.9, 0.2, 7, 'Carrot', null],
    ['Radish', '100 g raw', 32, 0.7, 6.7, 0.1, 7, 'Carrot', null],
    ['Sweet potato', '100 g raw', 109, 1.3, 24.2, 0.3, 7, 'Carrot', null],
    ['Onion', '100 g raw', 48, 1.5, 9.6, 0.2, 7, 'Carrot', null],
    ['Button mushroom', '100 g raw', 27, 3.7, 2.0, 0.4, 7, 'Carrot', null],
    ['Apple', '100 g raw', 62, 0.3, 13.1, 0.6, 15, 'Apple', null],
    ['Avocado', '100 g raw', 144, 3.0, 1.8, 13.9, 15, 'Apple', null],
    ['Custard apple', '100 g raw', 99, 1.6, 20.4, 0.7, 15, 'Apple', null],
    ['Fig', '100 g raw', 82, 2.0, 16.3, 0.4, 15, 'Apple', null],
    ['Amla', '100 g raw', 24, 0.3, 4.4, 0.2, 15, 'Apple', null],
    ['Grapes', '100 g raw', 94, 1.4, 20.5, 0.5, 15, 'Apple', null],
    ['Guava', '100 g raw', 32, 1.4, 5.1, 0.3, 15, 'Apple', null],
    ['Jackfruit', '100 g raw', 72, 2.7, 14.0, 0.1, 15, 'Apple', null],
    ['Sweet lime', '100 g raw', 27, 0.8, 5.2, 0.2, 15, 'Apple', null],
    ['Litchi', '100 g raw', 54, 1.0, 11.4, 0.3, 15, 'Apple', null],
    ['Banginapalli mango', '100 g raw', 42, 0.5, 8.2, 0.6, 15, 'Apple', null],
    ['Muskmelon', '100 g raw', 23, 0.4, 4.2, 0.3, 15, 'Apple', null],
    ['Orange', '100 g raw', 37, 0.7, 7.9, 0.1, 15, 'Apple', null],
    ['Papaya', '100 g raw', 24, 0.4, 4.6, 0.2, 15, 'Apple', null],
    ['Peach', '100 g raw', 40, 0.9, 7.8, 0.4, 15, 'Apple', null],
    ['Pear', '100 g raw', 38, 0.4, 8.1, 0.3, 15, 'Apple', null],
    ['Pineapple', '100 g raw', 43, 0.5, 9.4, 0.2, 15, 'Apple', null],
    ['Plum', '100 g raw', 57, 0.6, 12.1, 0.4, 15, 'Apple', null],
    ['Pomegranate', '100 g raw', 55, 1.3, 11.6, 0.1, 15, 'Apple', null],
    ['Sapota', '100 g raw', 73, 0.9, 13.9, 1.3, 15, 'Apple', null],
    ['Strawberry', '100 g raw', 25, 1.0, 3.4, 0.6, 15, 'Apple', null],
    ['Watermelon', '100 g raw', 20, 0.6, 3.9, 0.2, 15, 'Apple', null],
    ['Almonds', '20 g raw', 122, 3.7, 0.6, 11.7, 16, 'Wheat', null],
    ['Cashews', '20 g raw', 117, 3.8, 5.1, 9.0, 16, 'Wheat', null],
    ['Coconut', '20 g raw', 82, 0.8, 1.3, 8.3, 16, 'Wheat', null],
    ['Sesame', '20 g raw', 104, 4.3, 2.2, 8.6, 16, 'Wheat', null],
    ['Groundnuts', '20 g raw', 104, 4.7, 3.5, 7.9, 16, 'Wheat', null],
    ['Flaxseed', '20 g raw', 89, 3.7, 2.2, 7.1, 16, 'Wheat', null],
    ['Pistachios', '20 g raw', 108, 4.7, 3.2, 8.5, 16, 'Wheat', null],
    ['Sunflower seeds', '20 g raw', 117, 4.7, 1.4, 10.4, 16, 'Wheat', null],
    ['Walnuts', '20 g raw', 134, 3.0, 2.0, 12.9, 16, 'Wheat', null],
  ],
);
// category, approximate serving mass or volume, pieces (-1 = ml), basis
const portions = [
  ['Breakfast', 270, 0, 'Estimate'],
  ['Main meals', 420, 0, 'Estimate'],
  ['Meat & eggs', 100, 2, 'Estimate'],
  ['Main meals', 150, 0, 'Estimate'],
  ['Main meals', 300, 0, 'Estimate'],
  ['Pulses', 200, 0, 'Estimate'],
  ['Grains', 38, 1, 'Estimate'],
  ['Dairy', 180, 0, 'Estimate'],
  ['Snacks', 30, 0, 'Estimate'],
  ['Pulses', 25, 0, 'Nutrela label · rounded'],
  ['Grains', 100, 0, 'Estimate'],
  ['Pulses', 100, 0, 'Estimate'],
  ['Dairy', 100, 0, 'Estimate'],
  ['Dairy', 250, -1, 'Estimate'],
  ['Fruit', 118, 1, 'Estimate'],
  ['Meat & eggs', 100, 0, 'Estimate'],
  ['Breakfast', 100, 2, 'Estimate'],
  ['Breakfast', 190, 1, 'Estimate'],
  ['Dairy', 100, 0, 'Estimate'],
  ['Grains', 40, 0, 'Estimate'],
  ['Pulses', 100, 0, 'Estimate'],
  ['Snacks', 30, 0, 'Estimate'],
  ['Breakfast', 225, 0, 'Estimate'],
  ['Grains', 52, 2, 'Estimate'],
  ['Meat & eggs', 120, 2, 'Estimate'],
  ['Pulses', 220, 0, 'Estimate'],
  ['Drinks', 150, -1, 'Estimate'],
  ['Breakfast', 130, 1, 'Recipe estimate'],
  ['Breakfast', 200, 0, 'Recipe estimate'],
  ['Breakfast', 150, 1, 'Recipe estimate'],
  ['Breakfast', 60, 1, 'Recipe estimate'],
  ['Breakfast', 90, 1, 'Recipe estimate'],
  ['Breakfast', 140, 1, 'Recipe estimate'],
  ['Breakfast', 200, 0, 'Recipe estimate'],
  ['Breakfast', 35, 1, 'Recipe estimate'],
  ['Breakfast', 180, 0, 'Recipe estimate'],
  ['Breakfast', 110, 1, 'Recipe estimate'],
  ['Main meals', 160, 0, 'Recipe estimate'],
  ['Main meals', 160, 0, 'Recipe estimate'],
  ['Main meals', 160, 0, 'Recipe estimate'],
  ['Main meals', 200, 0, 'Recipe estimate'],
  ['Main meals', 220, 0, 'Recipe estimate'],
  ['Main meals', 200, 0, 'Recipe estimate'],
  ['Main meals', 150, 0, 'Recipe estimate'],
  ['Main meals', 150, -1, 'Recipe estimate'],
  ['Main meals', 10, 0, 'Recipe estimate'],
  ['Main meals', 100, 0, 'Recipe estimate'],
  ['Main meals', 150, 0, 'Recipe estimate'],
  ['Main meals', 150, 0, 'Recipe estimate'],
  ['Main meals', 250, 0, 'Recipe estimate'],
  ['Main meals', 200, 0, 'Recipe estimate'],
  ['Main meals', 70, 1, 'Recipe estimate'],
  ['Main meals', 30, 0, 'Recipe estimate'],
  ['Pulses', 100, 0, 'Recipe estimate'],
  ['Pulses', 100, 0, 'Recipe estimate'],
  ['Pulses', 100, 0, 'Recipe estimate'],
  ['Pulses', 100, 0, 'Recipe estimate'],
  ['Dairy', 250, -1, 'Recipe estimate'],
  ['Dairy', 200, -1, 'Recipe estimate'],
  ['Snacks', 25, 1, 'Recipe estimate'],
  ['Snacks', 70, 1, 'Recipe estimate'],
  ['Snacks', 30, 0, 'Recipe estimate'],
  ['Snacks', 100, 0, 'Recipe estimate'],
  ['Grains', 100, 0, 'Recipe estimate'],
  ['Grains', 100, 0, 'Recipe estimate'],
  ['Meat & eggs', 150, 0, 'Recipe estimate'],
  ['Meat & eggs', 300, 0, 'Recipe estimate'],
  ['Meat & eggs', 150, 0, 'Recipe estimate'],
  ['Meat & eggs', 150, 0, 'Recipe estimate'],
  ['Meat & eggs', 100, 1, 'Recipe estimate'],
  ['Grains', 40, 0, 'IFCT 2017 · A002'],
  ['Grains', 40, 0, 'IFCT 2017 · A003'],
  ['Grains', 40, 0, 'IFCT 2017 · A004'],
  ['Grains', 40, 0, 'IFCT 2017 · A005'],
  ['Grains', 40, 0, 'IFCT 2017 · A009'],
  ['Grains', 40, 0, 'IFCT 2017 · A010'],
  ['Grains', 40, 0, 'IFCT 2017 · A011'],
  ['Grains', 40, 0, 'IFCT 2017 · A012'],
  ['Grains', 40, 0, 'IFCT 2017 · A013'],
  ['Grains', 40, 0, 'IFCT 2017 · A015'],
  ['Grains', 40, 0, 'IFCT 2017 · A016'],
  ['Grains', 40, 0, 'IFCT 2017 · A017'],
  ['Grains', 40, 0, 'IFCT 2017 · A018'],
  ['Grains', 40, 0, 'IFCT 2017 · A019'],
  ['Grains', 40, 0, 'IFCT 2017 · A021'],
  ['Grains', 40, 0, 'IFCT 2017 · A022'],
  ['Grains', 40, 0, 'IFCT 2017 · A023'],
  ['Pulses', 30, 0, 'IFCT 2017 · B001'],
  ['Pulses', 30, 0, 'IFCT 2017 · B002'],
  ['Pulses', 30, 0, 'IFCT 2017 · B003'],
  ['Pulses', 30, 0, 'IFCT 2017 · B005'],
  ['Pulses', 30, 0, 'IFCT 2017 · B010'],
  ['Pulses', 30, 0, 'IFCT 2017 · B011'],
  ['Pulses', 30, 0, 'IFCT 2017 · B012'],
  ['Pulses', 30, 0, 'IFCT 2017 · B013'],
  ['Pulses', 30, 0, 'IFCT 2017 · B016'],
  ['Pulses', 30, 0, 'IFCT 2017 · B017'],
  ['Pulses', 30, 0, 'IFCT 2017 · B020'],
  ['Pulses', 30, 0, 'IFCT 2017 · B021'],
  ['Pulses', 30, 0, 'IFCT 2017 · B025'],
  ['Vegetables', 100, 0, 'IFCT 2017 · C015'],
  ['Vegetables', 100, 0, 'IFCT 2017 · C019'],
  ['Vegetables', 100, 0, 'IFCT 2017 · C020'],
  ['Vegetables', 100, 0, 'IFCT 2017 · C022'],
  ['Vegetables', 100, 0, 'IFCT 2017 · C033'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D001'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D004'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D007'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D031'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D033'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D036'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D039'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D043'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D046'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D049'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D054'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D056'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D061'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D063'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D066'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D068'],
  ['Vegetables', 100, 0, 'IFCT 2017 · D076'],
  ['Vegetables', 100, 0, 'IFCT 2017 · F001'],
  ['Vegetables', 100, 0, 'IFCT 2017 · F002'],
  ['Vegetables', 100, 0, 'IFCT 2017 · F006'],
  ['Vegetables', 100, 0, 'IFCT 2017 · F009'],
  ['Vegetables', 100, 0, 'IFCT 2017 · F013'],
  ['Vegetables', 100, 0, 'IFCT 2017 · G017'],
  ['Vegetables', 100, 0, 'IFCT 2017 · J001'],
  ['Fruit', 100, 0, 'IFCT 2017 · E001'],
  ['Fruit', 100, 0, 'IFCT 2017 · E007'],
  ['Fruit', 100, 0, 'IFCT 2017 · E016'],
  ['Fruit', 100, 0, 'IFCT 2017 · E020'],
  ['Fruit', 100, 0, 'IFCT 2017 · E021'],
  ['Fruit', 100, 0, 'IFCT 2017 · E025'],
  ['Fruit', 100, 0, 'IFCT 2017 · E028'],
  ['Fruit', 100, 0, 'IFCT 2017 · E030'],
  ['Fruit', 100, 0, 'IFCT 2017 · E034'],
  ['Fruit', 100, 0, 'IFCT 2017 · E035'],
  ['Fruit', 100, 0, 'IFCT 2017 · E036'],
  ['Fruit', 100, 0, 'IFCT 2017 · E045'],
  ['Fruit', 100, 0, 'IFCT 2017 · E047'],
  ['Fruit', 100, 0, 'IFCT 2017 · E049'],
  ['Fruit', 100, 0, 'IFCT 2017 · E050'],
  ['Fruit', 100, 0, 'IFCT 2017 · E051'],
  ['Fruit', 100, 0, 'IFCT 2017 · E053'],
  ['Fruit', 100, 0, 'IFCT 2017 · E054'],
  ['Fruit', 100, 0, 'IFCT 2017 · E055'],
  ['Fruit', 100, 0, 'IFCT 2017 · E060'],
  ['Fruit', 100, 0, 'IFCT 2017 · E063'],
  ['Fruit', 100, 0, 'IFCT 2017 · E065'],
  ['Nuts & seeds', 20, 0, 'IFCT 2017 · H001'],
  ['Nuts & seeds', 20, 0, 'IFCT 2017 · H005'],
  ['Nuts & seeds', 20, 0, 'IFCT 2017 · H007'],
  ['Nuts & seeds', 20, 0, 'IFCT 2017 · H011'],
  ['Nuts & seeds', 20, 0, 'IFCT 2017 · H012'],
  ['Nuts & seeds', 20, 0, 'IFCT 2017 · H014'],
  ['Nuts & seeds', 20, 0, 'IFCT 2017 · H018'],
  ['Nuts & seeds', 20, 0, 'IFCT 2017 · H020'],
  ['Nuts & seeds', 20, 0, 'IFCT 2017 · H021'],
];
// Stable, append-only recipe IDs. Portions and prices are editable estimates.
const regional = [
  ['Sarva pindi · Telangana rice pancake', 100, 232, 6, 34, 8, 18, 'Breakfast', null],
  ['Sakinalu · Rice flour rings', 30, 145, 2, 19, 6.8, 9, 'Snacks', null],
  ['Pachi pulusu · Tamarind broth', 150, 42, 1, 8, 0.7, 6, 'Main meals', null],
  ['Bachali kura pappu', 160, 169, 9, 25, 3.7, 15, 'Main meals', null],
  ['Dosakaya pappu', 160, 158, 8, 24, 3.3, 14, 'Main meals', null],
  ['Ulavacharu · Horse gram stew', 150, 110, 6, 17, 2, 16, 'Main meals', null],
  ['Gongura chicken', 150, 265, 25, 8, 14.8, 62, 'Main meals', 'meat'],
  ['Egg dosa · Kodi guddu dosa', 150, 250, 11, 29, 10, 28, 'Breakfast', 'egg'],
  ['Pappu charu', 150, 90, 4, 14, 2, 9, 'Main meals', null],
  ['Vankaya pachadi · Brinjal chutney', 40, 55, 1, 6, 3, 6, 'Main meals', null],
  ['Atukula upma · Aval', 180, 235, 5, 38, 7, 17, 'Breakfast', null],
  ['Ragi malt · Ragi java', 250, 160, 5, 28, 3, 16, 'Drinks', null],
  ['Punugulu · Dosa batter fritters', 80, 210, 5, 26, 9.5, 20, 'Snacks', null],
  ['Soya 65 · Soya chunks fry', 100, 185, 14, 16, 7.2, 15, 'Snacks', null],
  ['Chana sundal · Guggillu', 100, 178, 8, 24, 5.5, 10, 'Snacks', null],
  ['Moong dal chilla', 100, 169, 9, 22, 5, 16, 'Breakfast', null],
  ['Besan chilla', 110, 194, 9, 24, 7, 15, 'Breakfast', null],
  ['Vegetable khichdi', 200, 255, 9, 42, 5.7, 22, 'Main meals', null],
  ['Paneer bhurji', 120, 284, 18, 8, 20, 50, 'Main meals', null],
  ['Chicken pulao', 250, 431, 23, 51, 15, 75, 'Main meals', 'meat'],
];
for (const [name, amount, kcal, protein, carbs, fat, cost, group, diet] of regional) {
  const liquid = group === 'Drinks';
  foods.push([
    name,
    amount + (liquid ? ' ml' : ' g') + ' prepared',
    kcal,
    protein,
    carbs,
    fat,
    cost,
    liquid ? 'Milk' : 'CookingPot',
    diet,
  ]);
  portions.push([group, amount, liquid ? -1 : 0, 'Recipe estimate']);
}
const groups = ['Breakfast', 'Lunch', 'Snack', 'Dinner'];
const routines = [
  [
    'Upper Body Strength',
    45,
    'Intermediate',
    'Gym',
    [
      ['Dumbbell bench press', '3 × 10'],
      ['One-arm dumbbell row', '3 × 10 per side'],
      ['Shoulder press', '3 × 8'],
      ['Lat pulldown', '3 × 10'],
      ['Biceps curl', '3 × 12'],
      ['Triceps pushdown', '3 × 12'],
    ],
  ],
  [
    'Lower Body Strength',
    40,
    'Intermediate',
    'Gym',
    [
      ['Goblet squat', '3 × 10'],
      ['Romanian deadlift', '3 × 8'],
      ['Leg press', '3 × 10'],
      ['Reverse lunge', '2 × 8 per side'],
      ['Calf raise', '3 × 12'],
    ],
  ],
  [
    'Full Body Basics',
    25,
    'Beginner',
    'Home',
    [
      ['Chair squat', '2 × 10'],
      ['Wall push-up', '2 × 8'],
      ['Glute bridge', '2 × 10'],
      ['Bird dog', '2 × 6 per side'],
      ['Standing calf raise', '2 × 10'],
    ],
  ],
  [
    'Core & Mobility',
    15,
    'Beginner',
    'Home',
    [
      ['Shoulder rolls', '2 × 10'],
      ['Cat-cow stretch', '2 × 6'],
      ['Dead bug', '2 × 6 per side'],
      ['Kneeling plank', '2 × 15 sec'],
    ],
  ],
  [
    'Easy Cardio',
    20,
    'Beginner',
    'Home',
    [
      ['March in place', '3 min'],
      ['Side steps', '5 min'],
      ['Brisk walk', '9 min'],
      ['Easy walk', '3 min'],
    ],
  ],
];
function localDay(d = new Date()) {
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-');
}
function offset(day, n) {
  const d = new Date(day + 'T12:00:00');
  d.setDate(d.getDate() + n);
  return localDay(d);
}
function defaults() {
  return {
    name: 'Alex',
    goal: 'Build muscle',
    age: '',
    height: '',
    activity: 'Moderate',
    diet: 'All foods',
    budget: 20,
    kcal: 2400,
    protein: 120,
    carbs: 300,
    fat: 80,
    water: 3000,
    prices: foods.map((f) => f[6]),
  };
}
function sample() {
  const demo = { profile: defaults(), days: {}, example: true, version: 1 };
  const weights = [56.2, 56.5, 56.4, 56.8, 56.6, 56.9, 57];
  weights.forEach((weight, i) => {
    demo.days[offset(localDay(), i - 6)] = {
      weight,
      meals: [[0, 1, 0], [1, 1, 1], [2, 2, 2], [8, 1, 2], ...(i < 6 ? [[4, 1 + (i % 2), 3]] : [])],
      water: [2250, 2750, 2000, 3000, 2600, 2500, 1750][i],
      routine: [0, 1, 3, 0, 1, 4, 0][i],
      finished: [0, 1, 3, 4].includes(i),
    };
  });
  return demo;
}
function facts([id, qty, , custom]) {
  const food = custom || foods[id];
  return food.slice(2, 6).map((v) => v * qty);
}
function totals(entries) {
  return entries.reduce((s, row) => facts(row).map((x, i) => x + s[i]), [0, 0, 0, 0]);
}
function allowed(food, diet) {
  return diet === 'All foods' || !food[8] || (diet === 'Vegetarian + eggs' && food[8] === 'egg');
}
// Allow a second 25 g soya portion alongside one- or two-item snack choices.
function combinations(profile, remaining, excluded = []) {
  const ids = foods
    .map((_, i) => i)
    .filter(
      (i) =>
        (!portions[i][3].startsWith('IFCT') ||
          portions[i][0] === 'Fruit' ||
          ['Almonds', 'Cashews', 'Pistachios', 'Walnuts'].includes(foods[i][0])) &&
        ![162, 168, 169].includes(i) &&
        !['Avakaya pickle', 'Peanut chutney', 'Rasam · Charu'].includes(foods[i][0]) &&
        !excluded.includes(i) &&
        allowed(foods[i], profile.diet),
    );
  const items = ids.flatMap((x, j) => [
    [x],
    ...(x === 9 ? [[x, x]] : []),
    ...ids.slice(j + 1).map((y) => [x, y]),
  ]);
  return items
    .map((ids) => {
      const cost = ids.reduce((v, i) => v + profile.prices[i], 0);
      const [kcal, p] = totals(ids.map((i) => [i, 1]));
      return { ids, cost, kcal, p, score: Math.min(p, remaining) };
    })
    .filter((x) => x.cost <= profile.budget)
    .sort((a, b) => b.score - a.score || a.cost - b.cost || b.p - a.p);
}

// Template meals are filtered by pantry and diet before scoring day combinations.
const templates = [
  [
    [27, 52, 12],
    [28, 13],
    [33, 43],
    [36, 12, 14],
    [32, 43],
    [0, 14],
    [16, 11, 12],
    [22, 13],
    [24, 23],
    [2, 6, 14],
    [17, 12],
    [19, 13, 14, 8],
  ],
  [
    [10, 10, 37, 12],
    [10, 10, 38, 46],
    [10, 10, 39, 12],
    [40, 12],
    [41, 53],
    [49, 12],
    [66, 12],
    [1],
    [4, 12],
    [5, 6, 6],
    [10, 10, 11, 15],
    [25, 10, 10],
    [3, 6, 6],
    [9, 9, 10, 10, 12],
  ],
  [
    [53, 14],
    [54, 12],
    [57, 8],
    [62, 13],
    [7, 8],
    [21, 14],
    [2, 14],
    [9, 9],
    [13, 8],
    [20, 21],
    [14, 8],
  ],
  [
    [51, 51, 38],
    [63, 37, 12],
    [35, 43, 11],
    [6, 6, 65],
    [6, 6, 68],
    [6, 6, 67],
    [6, 6, 47],
    [4, 11, 12],
    [5, 6, 6, 12],
    [15, 6, 6, 12],
    [25, 6, 6],
    [3, 10, 10],
    [9, 9, 6, 6],
    [24, 6, 6, 12],
  ],
];
function buildDay(profile, excluded, limit) {
  const pools = templates.map((options, group) =>
    options
      .filter((ids) => ids.every((id) => !excluded.includes(id) && allowed(foods[id], profile.diet)))
      .map((ids) => {
        const rows = [...new Set(ids)].map((id) => [id, ids.filter((n) => n === id).length, group]);
        return { rows, cost: ids.reduce((s, id) => s + profile.prices[id], 0), nutrients: totals(rows) };
      }),
  );
  if (pools.some((pool) => !pool.length)) return [];
  const plans = [];
  for (const a of pools[0])
    for (const b of pools[1])
      for (const c of pools[2])
        for (const d of pools[3]) {
          const parts = [a, b, c, d],
            cost = parts.reduce((s, m) => s + m.cost, 0);
          if (cost > limit) continue;
          const kcal = parts.reduce((s, x) => s + x.nutrients[0], 0),
            protein = parts.reduce((s, x) => s + x.nutrients[1], 0);
          const score =
            Math.abs(kcal - profile.kcal) / profile.kcal +
            Math.abs(protein - profile.protein) / profile.protein;
          plans.push({ parts, cost, kcal, protein, score });
        }
  return plans.sort((a, b) => a.score - b.score || a.cost - b.cost);
}
