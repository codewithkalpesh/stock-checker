import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Plus,
  Search,
  Package,
  Trash2,
  FileDown,
  RotateCcw,
  Minus,
  ShoppingCart,
  X,
  AlertCircle,
  CheckCircle2,
  Copy,
} from "lucide-react";
import jsPDF from "jspdf";

function Distributor({
  distributor,
  onBack,
  onUpdateDistributor,
}) {
  const [productInputs, setProductInputs] =
    useState([""]);

  const [search, setSearch] =
    useState("");

  const [showAddProduct, setShowAddProduct] =
    useState(false);

  const [copySuccess, setCopySuccess] =
    useState(false);

  const inputRefs =
    useRef([]);

  /*
  =====================================================
  PRODUCTS
  =====================================================
  */

  const products = [
    ...(distributor.products || []),
  ].sort((a, b) =>
    a.name.localeCompare(
      b.name,
      undefined,
      {
        sensitivity: "base",
      }
    )
  );

  /*
  =====================================================
  GET QUANTITY
  =====================================================
  */

  const getQuantity = (product) => {
    if (
      typeof product.quantity ===
      "number"
    ) {
      return Math.max(
        0,
        product.quantity
      );
    }

    return 0;
  };

  /*
  =====================================================
  PRODUCTS TO ORDER
  =====================================================
  */

  const orderProducts =
    products.filter(
      (product) =>
        getQuantity(product) > 0
    );

  /*
  =====================================================
  TOTAL ORDER QUANTITY
  =====================================================
  */

  const totalOrderQuantity =
    orderProducts.reduce(
      (total, product) =>
        total +
        getQuantity(product),
      0
    );

  /*
  =====================================================
  SEARCH
  =====================================================
  */

  const filteredProducts =
    products.filter((product) =>
      product.name
        .toLowerCase()
        .includes(
          search.toLowerCase()
        )
    );

  /*
  =====================================================
  AUTO FOCUS ADD PRODUCT
  =====================================================
  */

  useEffect(() => {
    if (showAddProduct) {
      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 50);
    }
  }, [showAddProduct]);

  /*
  =====================================================
  UPDATE PRODUCT INPUT
  =====================================================
  */

  const updateProductInput = (
    index,
    value
  ) => {
    setProductInputs(
      (current) =>
        current.map(
          (item, itemIndex) =>
            itemIndex === index
              ? value
              : item
        )
    );
  };

  /*
  =====================================================
  FIND EXISTING PRODUCT
  =====================================================
  */

  const findProductMatch = (
    productName,
    currentIndex
  ) => {
    const trimmedName =
      productName.trim();

    if (!trimmedName) {
      return null;
    }

    const lowerName =
      trimmedName.toLowerCase();

    /*
    Existing distributor product
    */

    const existingProduct =
      products.find((product) =>
        product.name
          .toLowerCase()
          .includes(lowerName)
      );

    if (existingProduct) {
      return existingProduct.name;
    }

    /*
    Duplicate in current input
    */

    const duplicateInput =
      productInputs.find(
        (inputName, index) =>
          index !== currentIndex &&
          inputName.trim() &&
          inputName
            .toLowerCase()
            .includes(lowerName)
      );

    if (duplicateInput) {
      return duplicateInput.trim();
    }

    return null;
  };

  /*
  =====================================================
  REMOVE INPUT BOX
  =====================================================
  */

  const removeInputBox = (
    index
  ) => {
    setProductInputs(
      (current) => {
        if (
          current.length === 1
        ) {
          return [""];
        }

        return current.filter(
          (_, itemIndex) =>
            itemIndex !== index
        );
      }
    );

    setTimeout(() => {
      const focusIndex =
        index > 0
          ? index - 1
          : 0;

      inputRefs.current[
        focusIndex
      ]?.focus();
    }, 50);
  };

  /*
  =====================================================
  TAB + ENTER
  =====================================================
  */

  const handleInputKeyDown = (
    event,
    index
  ) => {
    /*
    ENTER
    */

    if (
      event.key === "Enter"
    ) {
      event.preventDefault();

      addAllProducts();

      return;
    }

    /*
    TAB
    */

    if (
      event.key === "Tab" &&
      !event.shiftKey &&
      index ===
        productInputs.length - 1
    ) {
      event.preventDefault();

      setProductInputs(
        (current) => [
          ...current,
          "",
        ]
      );

      setTimeout(() => {
        inputRefs.current[
          index + 1
        ]?.focus();
      }, 50);
    }
  };

  /*
  =====================================================
  ADD ALL PRODUCTS
  =====================================================
  */

  const addAllProducts = () => {
    const validProducts =
      productInputs
        .map((name) =>
          name.trim()
        )
        .filter(Boolean);

    if (
      validProducts.length === 0
    ) {
      return;
    }

    /*
    Find duplicates
    */

    const duplicateProducts =
      [];

    validProducts.forEach(
      (
        productName,
        index
      ) => {
        const lowerName =
          productName.toLowerCase();

        /*
        Existing product
        */

        const existingProduct =
          products.find(
            (product) =>
              product.name
                .toLowerCase()
                .includes(
                  lowerName
                )
          );

        if (existingProduct) {
          duplicateProducts.push(
            existingProduct.name
          );

          return;
        }

        /*
        Duplicate in current list
        */

        const duplicateInside =
          validProducts.find(
            (
              otherName,
              otherIndex
            ) =>
              otherIndex !==
                index &&
              otherName
                .toLowerCase()
                .includes(
                  lowerName
                )
          );

        if (duplicateInside) {
          duplicateProducts.push(
            duplicateInside
          );
        }
      }
    );

    const uniqueDuplicates = [
      ...new Set(
        duplicateProducts
      ),
    ];

    /*
    Stop duplicate
    */

    if (
      uniqueDuplicates.length >
      0
    ) {
      window.alert(
        `These products already exist:\n\n${uniqueDuplicates.join(
          "\n"
        )}\n\nPlease remove them before adding.`
      );

      return;
    }

    /*
    Create new products
    */

    const newProducts =
      validProducts.map(
        (
          name,
          index
        ) => ({
          id:
            Date.now() +
            index +
            Math.random(),

          name,

          quantity: 0,
        })
      );

    /*
    Sort alphabetically
    */

    const updatedProducts = [
      ...products,
      ...newProducts,
    ].sort((a, b) =>
      a.name.localeCompare(
        b.name,
        undefined,
        {
          sensitivity: "base",
        }
      )
    );

    /*
    Save
    */

    onUpdateDistributor({
      ...distributor,

      products:
        updatedProducts,
    });

    /*
    Reset
    */

    setProductInputs([""]);

    setShowAddProduct(false);
  };

  /*
  =====================================================
  CHANGE QUANTITY
  =====================================================
  */

  const changeQuantity = (
    productId,
    change
  ) => {
    const updatedProducts =
      products.map(
        (product) => {
          if (
            product.id !==
            productId
          ) {
            return product;
          }

          const currentQuantity =
            getQuantity(product);

          const newQuantity =
            Math.max(
              0,
              currentQuantity +
                change
            );

          return {
            ...product,

            quantity:
              newQuantity,
          };
        }
      );

    onUpdateDistributor({
      ...distributor,

      products:
        updatedProducts,
    });
  };

  /*
  =====================================================
  MANUAL QUANTITY INPUT
  =====================================================
  */

  const handleQuantityChange = (
    productId,
    value
  ) => {
    /*
    Empty input
    */

    if (value === "") {
      const updatedProducts =
        products.map(
          (product) =>
            product.id ===
            productId
              ? {
                  ...product,

                  quantity: 0,
                }
              : product
        );

      onUpdateDistributor({
        ...distributor,

        products:
          updatedProducts,
      });

      return;
    }

    const numericValue =
      parseInt(
        value,
        10
      );

    if (
      Number.isNaN(
        numericValue
      ) ||
      numericValue < 0
    ) {
      return;
    }

    const updatedProducts =
      products.map(
        (product) =>
          product.id ===
          productId
            ? {
                ...product,

                quantity:
                  numericValue,
              }
            : product
      );

    onUpdateDistributor({
      ...distributor,

      products:
        updatedProducts,
    });
  };

  /*
  =====================================================
  DELETE PRODUCT
  =====================================================
  */

  const deleteProduct = (
    productId
  ) => {
    const product =
      products.find(
        (item) =>
          item.id ===
          productId
      );

    const confirmed =
      window.confirm(
        `Delete "${product?.name}"?`
      );

    if (!confirmed) {
      return;
    }

    const updatedProducts =
      products.filter(
        (product) =>
          product.id !==
          productId
      );

    onUpdateDistributor({
      ...distributor,

      products:
        updatedProducts,
    });
  };

  /*
  =====================================================
  RESET QUANTITIES
  =====================================================
  */

  const resetQuantities =
    () => {
      if (
        products.length === 0
      ) {
        return;
      }

      const confirmed =
        window.confirm(
          "Reset all order quantities to 0?"
        );

      if (!confirmed) {
        return;
      }

      const resetProducts =
        products.map(
          (product) => ({
            ...product,

            quantity: 0,
          })
        );

      onUpdateDistributor({
        ...distributor,

        products:
          resetProducts,
      });
    };

  /*
  =====================================================
  COPY ORDER
  =====================================================
  */

  const copyOrder =
    async () => {
      if (
        orderProducts.length ===
        0
      ) {
        window.alert(
          "You have not selected any products to order."
        );

        return;
      }

      /*
      Build order lines
      */

      const orderLines =
        orderProducts.map(
          (
            product,
            index
          ) =>
            `${index + 1}. ${product.name} - ${getQuantity(
              product
            )}`
        );

      /*
      WhatsApp friendly format
      */

      const orderText = [
        `📦 ORDER - ${distributor.name}`,
        "",
        ...orderLines,
        "",
        `📊 Total: ${orderProducts.length} items | ${totalOrderQuantity} units`,
      ].join("\n");

      try {
        await navigator.clipboard.writeText(
          orderText
        );

        setCopySuccess(true);

        setTimeout(() => {
          setCopySuccess(false);
        }, 2500);
      } catch (error) {
        /*
        Clipboard fallback
        */

        try {
          const textArea =
            document.createElement(
              "textarea"
            );

          textArea.value =
            orderText;

          textArea.style.position =
            "fixed";

          textArea.style.left =
            "-9999px";

          textArea.style.top =
            "0";

          document.body.appendChild(
            textArea
          );

          textArea.focus();

          textArea.select();

          document.execCommand(
            "copy"
          );

          document.body.removeChild(
            textArea
          );

          setCopySuccess(true);

          setTimeout(() => {
            setCopySuccess(
              false
            );
          }, 2500);
        } catch (fallbackError) {
          window.alert(
            "Unable to copy the order. Please try again."
          );
        }
      }
    };

  /*
  =====================================================
  DOWNLOAD COMPACT PDF
  =====================================================
  */

  const downloadReport =
    () => {
      if (
        orderProducts.length ===
        0
      ) {
        window.alert(
          "You have not selected any products to order."
        );

        return;
      }

      const pdf =
        new jsPDF();

      const pageWidth =
        210;

      const marginLeft =
        15;

      const marginRight =
        15;

      const today =
        new Date();

      const formattedDate =
        today.toLocaleDateString(
          "en-IN",
          {
            day: "2-digit",
            month: "short",
            year: "numeric",
          }
        );

      /*
      COLORS
      */

      const navy = [
        15,
        23,
        42,
      ];

      const blue = [
        37,
        99,
        235,
      ];

      const lightBlue = [
        239,
        246,
        255,
      ];

      const lightGray = [
        248,
        250,
        252,
      ];

      const borderGray = [
        226,
        232,
        240,
      ];

      const textDark = [
        30,
        41,
        59,
      ];

      const textGray = [
        100,
        116,
        139,
      ];

      const white = [
        255,
        255,
        255,
      ];

      /*
      HEADER
      */

      const drawHeader =
        () => {
          pdf.setFillColor(
            ...navy
          );

          pdf.rect(
            0,
            0,
            pageWidth,
            31,
            "F"
          );

          pdf.setFillColor(
            ...blue
          );

          pdf.rect(
            0,
            0,
            5,
            31,
            "F"
          );

          pdf.setTextColor(
            ...white
          );

          pdf.setFont(
            "helvetica",
            "bold"
          );

          pdf.setFontSize(
            14
          );

          pdf.text(
            "STOCK CHECKER",
            13,
            12
          );

          pdf.setFontSize(
            8
          );

          pdf.setFont(
            "helvetica",
            "normal"
          );

          pdf.text(
            "ORDER REPORT",
            13,
            22
          );

          pdf.setFont(
            "helvetica",
            "bold"
          );

          pdf.text(
            formattedDate,
            pageWidth -
              15,
            16,
            {
              align:
                "right",
            }
          );

          pdf.setTextColor(
            ...textDark
          );

          pdf.setFontSize(
            9
          );

          pdf.setFont(
            "helvetica",
            "bold"
          );

          pdf.text(
            "Distributor:",
            marginLeft,
            41
          );

          pdf.setFont(
            "helvetica",
            "normal"
          );

          pdf.text(
            distributor.name,
            39,
            41
          );
        };

      /*
      TABLE HEADER
      */

      const drawTableHeader =
        (y) => {
          pdf.setFillColor(
            ...blue
          );

          pdf.rect(
            marginLeft,
            y,
            pageWidth -
              marginLeft -
              marginRight,
            10,
            "F"
          );

          pdf.setTextColor(
            ...white
          );

          pdf.setFont(
            "helvetica",
            "bold"
          );

          pdf.setFontSize(
            8
          );

          pdf.text(
            "#",
            19,
            y + 7
          );

          pdf.text(
            "PRODUCT",
            34,
            y + 7
          );

          pdf.text(
            "QTY",
            180,
            y + 7,
            {
              align:
                "right",
            }
          );
        };

      /*
      FOOTER
      */

      const drawFooter =
        () => {
          pdf.setDrawColor(
            ...borderGray
          );

          pdf.setLineWidth(
            0.2
          );

          pdf.line(
            marginLeft,
            283,
            pageWidth -
              marginRight,
            283
          );

          pdf.setTextColor(
            ...textGray
          );

          pdf.setFont(
            "helvetica",
            "normal"
          );

          pdf.setFontSize(
            7
          );

          pdf.text(
            "Stock Checker",
            marginLeft,
            290
          );

          pdf.text(
            `Page ${pdf.getNumberOfPages()}`,
            pageWidth -
              marginRight,
            290,
            {
              align:
                "right",
            }
          );
        };

      /*
      FIRST PAGE
      */

      drawHeader();

      let y = 51;

      drawTableHeader(y);

      y += 13;

      const rowHeight =
        7.5;

      /*
      PRODUCTS
      */

      orderProducts.forEach(
        (
          product,
          index
        ) => {
          if (y > 272) {
            drawFooter();

            pdf.addPage();

            drawHeader();

            y = 51;

            drawTableHeader(
              y
            );

            y += 13;
          }

          /*
          Alternate background
          */

          if (
            index % 2 ===
            0
          ) {
            pdf.setFillColor(
              ...lightGray
            );

            pdf.rect(
              marginLeft,
              y - 5,
              pageWidth -
                marginLeft -
                marginRight,
              rowHeight,
              "F"
            );
          }

          /*
          Number
          */

          pdf.setTextColor(
            ...textGray
          );

          pdf.setFont(
            "helvetica",
            "normal"
          );

          pdf.setFontSize(
            8
          );

          pdf.text(
            `${index + 1}`,
            19,
            y
          );

          /*
          Product name
          */

          pdf.setTextColor(
            ...textDark
          );

          pdf.setFontSize(
            8.5
          );

          let productName =
            product.name;

          if (
            productName.length >
            65
          ) {
            productName =
              productName.substring(
                0,
                62
              ) + "...";
          }

          pdf.text(
            productName,
            34,
            y
          );

          /*
          Quantity
          */

          pdf.setTextColor(
            ...blue
          );

          pdf.setFont(
            "helvetica",
            "bold"
          );

          pdf.setFontSize(
            8.5
          );

          pdf.text(
            `${getQuantity(
              product
            )}`,
            180,
            y,
            {
              align:
                "right",
            }
          );

          /*
          Row line
          */

          pdf.setDrawColor(
            ...borderGray
          );

          pdf.setLineWidth(
            0.1
          );

          pdf.line(
            marginLeft,
            y + 3,
            pageWidth -
              marginRight,
            y + 3
          );

          y += rowHeight;
        }
      );

      /*
      TOTAL
      */

      if (y > 268) {
        drawFooter();

        pdf.addPage();

        drawHeader();

        y = 51;
      }

      y += 5;

      pdf.setFillColor(
        ...lightBlue
      );

      pdf.roundedRect(
        marginLeft,
        y,
        pageWidth -
          marginLeft -
          marginRight,
        17,
        2,
        2,
        "F"
      );

      pdf.setTextColor(
        ...blue
      );

      pdf.setFont(
        "helvetica",
        "bold"
      );

      pdf.setFontSize(
        8
      );

      pdf.text(
        `Products to Order: ${orderProducts.length}`,
        20,
        y + 10
      );

      pdf.text(
        `Total Quantity: ${totalOrderQuantity}`,
        180,
        y + 10,
        {
          align:
            "right",
        }
      );

      /*
      FOOTER
      */

      drawFooter();

      /*
      SAVE
      */

      const safeName =
        distributor.name
          .replace(
            /[^a-z0-9]/gi,
            "_"
          )
          .toLowerCase();

      pdf.save(
        `${safeName}_order_report.pdf`
      );
    };

  /*
  =====================================================
  UI
  =====================================================
  */

  return (
    <div className="distributor-page">

      {/* =================================================
          TOP BAR
      ================================================= */}

      <div className="distributor-topbar">

        <button
          className="back-button"
          onClick={onBack}
        >
          <ArrowLeft
            size={20}
          />

          Back
        </button>

        <button
          className="primary-button"
          onClick={() => {
            setProductInputs(
              [""]
            );

            setShowAddProduct(
              true
            );
          }}
        >
          <Plus size={20} />

          Add Products
        </button>

      </div>

      {/* =================================================
          HEADING
      ================================================= */}

      <div className="distributor-heading">

        <div className="title-row">

          <div className="large-icon">
            <Package
              size={28}
            />
          </div>

          <div>

            <h1>
              {distributor.name}
            </h1>

            <p>
              Select how many units you need to order
            </p>

          </div>

        </div>

      </div>

      {/* =================================================
          STATS
      ================================================= */}

      <div className="stats-grid">

        <div className="stat-card">

          <span>
            Total Products
          </span>

          <strong>
            {products.length}
          </strong>

        </div>

        <div className="stat-card available">

          <span>
            Products to Order
          </span>

          <strong>
            {
              orderProducts.length
            }
          </strong>

        </div>

        <div className="stat-card required">

          <span>
            Total Units to Order
          </span>

          <strong>
            {
              totalOrderQuantity
            }
          </strong>

        </div>

      </div>

      {/* =================================================
          ORDER ACTIONS
      ================================================= */}

      {products.length > 0 && (

        <div className="report-actions">

          {/* COPY */}

          <button
            className={`copy-button ${
              copySuccess
                ? "copy-success"
                : ""
            }`}
            onClick={
              copyOrder
            }
          >

            {copySuccess ? (
              <CheckCircle2
                size={19}
              />
            ) : (
              <Copy
                size={19}
              />
            )}

            {copySuccess
              ? "Copied!"
              : "Copy Order"}

          </button>

          {/* PDF */}

          <button
            className="download-button"
            onClick={
              downloadReport
            }
          >
            <FileDown
              size={19}
            />

            Download PDF
          </button>

          {/* RESET */}

          <button
            className="reset-button"
            onClick={
              resetQuantities
            }
          >
            <RotateCcw
              size={18}
            />

            Reset
          </button>

        </div>

      )}

      {/* =================================================
          SEARCH
      ================================================= */}

      <div className="search-box">

        <Search
          size={20}
        />

        <input
          type="text"
          placeholder="Search products..."
          value={search}
          onChange={(
            event
          ) =>
            setSearch(
              event.target.value
            )
          }
        />

        {search && (

          <button
            className="clear-search"
            onClick={() =>
              setSearch("")
            }
          >
            <X
              size={16}
            />
          </button>

        )}

      </div>

      {/* =================================================
          PRODUCTS
      ================================================= */}

      <div className="product-section">

        <div className="product-section-header">

          <h2>
            Products
          </h2>

          <span>
            {
              filteredProducts.length
            }{" "}
            items
          </span>

        </div>

        {filteredProducts.length ===
        0 ? (

          <div className="no-products">

            <Package
              size={42}
            />

            <h3>

              {products.length ===
              0
                ? "No products yet"
                : "No products found"}

            </h3>

            <p>

              {products.length ===
              0
                ? "Add products supplied by this distributor."
                : "Try a different search."}

            </p>

            {products.length ===
              0 && (

              <button
                className="primary-button"
                onClick={() => {
                  setProductInputs(
                    [""]
                  );

                  setShowAddProduct(
                    true
                  );
                }}
              >
                <Plus
                  size={18}
                />

                Add Products
              </button>

            )}

          </div>

        ) : (

          <div className="product-list">

            {filteredProducts.map(
              (
                product,
                index
              ) => {

                const quantity =
                  getQuantity(
                    product
                  );

                const needsOrder =
                  quantity > 0;

                return (

                  <div
                    className={`product-row ${
                      needsOrder
                        ? "needs-order"
                        : "no-order"
                    }`}
                    key={
                      product.id
                    }
                  >

                    {/* NUMBER */}

                    <div className="product-number">
                      {
                        index + 1
                      }
                    </div>

                    {/* NAME */}

                    <div className="product-name">
                      {
                        product.name
                      }
                    </div>

                    {/* QUANTITY */}

                    <div className="quantity-control">

                      <button
                        className="quantity-button"
                        onClick={() =>
                          changeQuantity(
                            product.id,
                            -1
                          )
                        }
                        disabled={
                          quantity ===
                          0
                        }
                        title="Decrease"
                      >
                        <Minus
                          size={16}
                        />
                      </button>

                      <input
                        className="quantity-input"
                        type="number"
                        min="0"
                        value={
                          quantity
                        }
                        onChange={(
                          event
                        ) =>
                          handleQuantityChange(
                            product.id,
                            event
                              .target
                              .value
                          )
                        }
                      />

                      <button
                        className="quantity-button"
                        onClick={() =>
                          changeQuantity(
                            product.id,
                            1
                          )
                        }
                        title="Increase"
                      >
                        <Plus
                          size={16}
                        />
                      </button>

                    </div>

                    {/* STATUS */}

                    <div className="stock-status">

                      {needsOrder ? (

                        <span className="stock-badge order-badge">

                          <ShoppingCart
                            size={14}
                          />

                          Order{" "}
                          {
                            quantity
                          }

                        </span>

                      ) : (

                        <span className="stock-badge no-order-badge">
                          Don't Order
                        </span>

                      )}

                    </div>

                    {/* DELETE */}

                    <button
                      className="product-delete"
                      onClick={() =>
                        deleteProduct(
                          product.id
                        )
                      }
                      title="Delete"
                    >
                      <Trash2
                        size={18}
                      />
                    </button>

                  </div>

                );
              }
            )}

          </div>

        )}

      </div>

      {/* =================================================
          ADD PRODUCTS MODAL
      ================================================= */}

      {showAddProduct && (

        <div className="modal-overlay">

          <div className="modal add-products-modal">

            {/* HEADER */}

            <div className="modal-header">

              <div>

                <h2>
                  Add Products
                </h2>

                <p>
                  Add products supplied by{" "}
                  <strong>
                    {
                      distributor.name
                    }
                  </strong>
                </p>

              </div>

              <button
                className="close-button"
                onClick={() =>
                  setShowAddProduct(
                    false
                  )
                }
                title="Close"
              >
                <X
                  size={22}
                />
              </button>

            </div>

            {/* INPUTS */}

            <div className="bulk-product-inputs">

              {productInputs.map(
                (
                  productName,
                  index
                ) => {

                  const existingMatch =
                    findProductMatch(
                      productName,
                      index
                    );

                  return (

                    <div
                      className="bulk-input-wrapper"
                      key={
                        index
                      }
                    >

                      <div className="bulk-input-row">

                        <div className="bulk-input-number">
                          {
                            index +
                            1
                          }
                        </div>

                        <input
                          ref={(
                            element
                          ) => {
                            inputRefs.current[
                              index
                            ] =
                              element;
                          }}
                          type="text"
                          placeholder={`Product ${
                            index +
                            1
                          }`}
                          value={
                            productName
                          }
                          onChange={(
                            event
                          ) =>
                            updateProductInput(
                              index,
                              event
                                .target
                                .value
                            )
                          }
                          onKeyDown={(
                            event
                          ) =>
                            handleInputKeyDown(
                              event,
                              index
                            )
                          }
                          className={
                            existingMatch
                              ? "duplicate-input"
                              : ""
                          }
                        />

                        {productInputs.length >
                          1 && (

                          <button
                            className="remove-input-button"
                            onClick={() =>
                              removeInputBox(
                                index
                              )
                            }
                            title="Remove"
                          >
                            ×
                          </button>

                        )}

                      </div>

                      {/* EXISTING */}

                      {existingMatch && (

                        <div className="product-exists-warning">

                          <AlertCircle
                            size={
                              15
                            }
                          />

                          <span>
                            Product already exists:{" "}
                            <strong>
                              {
                                existingMatch
                              }
                            </strong>
                          </span>

                        </div>

                      )}

                      {/* NEW */}

                      {productName.trim() &&
                        !existingMatch && (

                        <div className="new-product-message">

                          <CheckCircle2
                            size={
                              14
                            }
                          />

                          New product

                        </div>

                      )}

                    </div>

                  );
                }
              )}

            </div>

            {/* KEYBOARD HINT */}

            <div className="keyboard-hint">

              <span>

                <kbd>
                  Tab
                </kbd>

                Next product

              </span>

              <span>

                <kbd>
                  Enter
                </kbd>

                Add all products

              </span>

            </div>

            {/* ACTIONS */}

            <div className="modal-actions">

              <button
                className="secondary-button"
                onClick={() =>
                  setShowAddProduct(
                    false
                  )
                }
              >
                Cancel
              </button>

              <button
                className="primary-button"
                onClick={
                  addAllProducts
                }
              >
                <Plus
                  size={18}
                />

                Add All Products
              </button>

            </div>

          </div>

        </div>

      )}

    </div>
  );
}

export default Distributor;