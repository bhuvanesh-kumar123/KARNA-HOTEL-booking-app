const { defineModel, F } = require('../lib/mysqlOdm');

const RestaurantSettings = defineModel({
  name: 'RestaurantSettings',
  table: 'restaurant_settings',
  fields: {
    _id: F.id(),
    name: F.string('name', 'KARNA HOTEL'),
    tagline: F.string('tagline', 'Authentic Indian flavours, served with soul.'),
    description: F.string('description', ''),
    phone: F.string('phone', '+91 98765 43210'),
    email: F.string('email', 'hello@karnahotel.com'),
    address: F.json('address', () => ({
      line1: '12 Temple Street',
      line2: '',
      city: 'Madurai',
      state: 'Tamil Nadu',
      pincode: '625001',
    })),
    openingHours: F.json('opening_hours', () => []),
    taxRate: F.number('tax_rate', 5),
    deliveryFee: F.number('delivery_fee', 49),
    freeDeliveryAbove: F.number('free_delivery_above', 999),
    minOrder: F.number('min_order', 199),
    isOpen: F.boolean('is_open', true),
    mapUrl: F.string('map_url', 'https://maps.google.com/?q=Karna+Hotel+Madurai'),
    social: F.json('social', () => ({
      instagram: 'https://instagram.com',
      facebook: 'https://facebook.com',
      x: 'https://x.com',
    })),
    createdAt: F.date('created_at', null),
    updatedAt: F.date('updated_at', null),
  },
  statics: {
    async getSettings() {
      let settings = await this.findOne();
      if (!settings) settings = await this.create({});
      return settings;
    },
  },
});

module.exports = RestaurantSettings;
