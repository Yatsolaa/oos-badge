import '@shopify/ui-extensions/preact';
import {render} from "preact";
import {useEffect, useState} from "preact/hooks";

export default async () => {
  render(<Extension />, document.body)
};

function Extension() {
  const [showSoldOutBadge, setShowSoldOutBadge] = useState(false);

  useEffect(() => {
    const checkInventory = async () => {
      const lineItem = shopify.target.current;
      const variantId = lineItem.merchandise.id;
      const productTitle = lineItem.merchandise.title;
      const cartQuantity = lineItem.quantity;

      // Query the custom.inventory metafield from the variant
      const query = `
        query getVariantInventory($id: ID!) {
          node(id: $id) {
            ... on ProductVariant {
              id
              inventoryMetafield: metafield(namespace: "custom", key: "inventory") {
                value
                type
              }
            }
          }
        }
      `;

      try {
        const result = await shopify.query(query, { variables: { id: variantId } });
        
        const inventoryValue = result?.data?.node?.inventoryMetafield?.value;
        const stockQuantity = parseInt(inventoryValue, 10) || 0;
        
        console.log(`Product: "${productTitle}"`, {
          stockQuantity,
          cartQuantity,
          isNegativeStock: stockQuantity < 0,
          cartExceedsStock: cartQuantity > stockQuantity
        });

        // Show badge if stock is negative OR cart quantity exceeds stock
        if (stockQuantity < 0 || cartQuantity > stockQuantity) {
          setShowSoldOutBadge(true);
        } else {
          setShowSoldOutBadge(false);
        }
      } catch (error) {
        console.error('Error fetching inventory:', error);
      }
    };

    checkInventory();
  }, []);

  // Only render badge if conditions are met
  if (!showSoldOutBadge) {
    return null;
  }

  return (
    <s-badge tone="critical">Sold out</s-badge>
  );
}